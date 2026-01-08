sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/m/MessageToast",
  "sap/m/Input",
  "sap/m/Label",
  "sap/m/Text",
  "sap/m/VBox",
  "sap/m/Button",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageBox"
], function (Controller, MessageToast, Input, Label, Text, VBox, Button, JSONModel, MessageBox) {
  "use strict";

  return Controller.extend("com.rfplatform.inventory.controller.RFScreen", {
    onInit: function () {
      this.getOwnerComponent().getRouter().getRoute("rfscreen").attachPatternMatched(this._onRouteMatched, this);
      
      // Subscribe to function key events
      this.getOwnerComponent().getEventBus().subscribe("rfplatform", "functionKey", this._onFunctionKey, this);

      // Initialize screen model
      const screenModel = new JSONModel({});
      this.getView().setModel(screenModel, "screen");

      // Input data model
      this.inputData = {};
    },

    _onRouteMatched: function () {
      // Load current screen from session
      this._loadCurrentScreen();
    },

    _loadCurrentScreen: function () {
      const sessionModel = this.getOwnerComponent().getModel("session");
      const sessionId = sessionModel.getProperty("/sessionId");

      if (!sessionId) {
        MessageToast.show("No active session");
        this.getOwnerComponent().getRouter().navTo("menu");
        return;
      }

      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      // Get session context to retrieve current screen
      fetch(apiUrl + "/rf/session/" + sessionId, {
        credentials: "include"
      })
      .then(response => response.json())
      .then(data => {
        if (data.success && data.context) {
          // Get screen JSON for current screen
          this._renderScreen(data.context.current_screen);
        }
      })
      .catch(error => {
        console.error("Error loading screen:", error);
        MessageToast.show("Failed to load screen");
      });
    },

    _renderScreen: function (screenId) {
      const sessionModel = this.getOwnerComponent().getModel("session");
      const sessionId = sessionModel.getProperty("/sessionId");
      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      // For initial load, we need to generate screen JSON
      // In production, this would come from the session context
      // For now, we'll use the last stored screen data
      const screenData = sessionModel.getProperty("/screenData");
      
      if (screenData) {
        this._buildScreenUI(screenData);
      }
    },

    _buildScreenUI: function (screenJson) {
      const oContainer = this.byId("screenContainer");
      oContainer.destroyContent();

      // Reset input data
      this.inputData = {};

      // Set title
      this.byId("screenTitle").setText(screenJson.title);

      // Store screen data
      const screenModel = this.getView().getModel("screen");
      screenModel.setData(screenJson);

      // Render fields
      screenJson.fields.forEach((field, index) => {
        const oFieldBox = new VBox({
          class: "sapUiSmallMarginBottom"
        });

        const oLabel = new Label({
          text: field.label + (field.mandatory ? " *" : ""),
          required: field.mandatory
        });
        oFieldBox.addItem(oLabel);

        // Create control based on input mode
        let oControl;
        
        if (field.inputMode === "DISPLAY") {
          // Display-only field
          oControl = new Text({
            text: field.defaultValue || "",
            class: "rfDisplayField"
          });
          oControl.addStyleClass("sapUiSmallMarginBottom");
        } else {
          // Input or Scan field
          oControl = new Input({
            id: this.createId("field_" + field.fieldId),
            value: field.defaultValue || "",
            maxLength: field.length,
            placeholder: field.helpText || field.label,
            editable: true,
            class: field.inputMode === "SCAN" ? "rfInputField" : ""
          });

          // Add change handler
          oControl.attachChange((oEvent) => {
            this.inputData[field.fieldId] = oEvent.getParameter("value");
          });

          // Auto-focus first input field
          if (index === 0) {
            setTimeout(() => {
              oControl.focus();
            }, 100);
          }
        }

        oFieldBox.addItem(oControl);
        oContainer.addContent(oFieldBox);
      });

      // Add confirm button for review screens
      if (screenJson.screenType === "REVIEW") {
        const oConfirmButton = new Button({
          text: "Confirm & Post",
          type: "Emphasized",
          press: this.onConfirmPost.bind(this),
          class: "sapUiMediumMarginTop"
        });
        oContainer.addContent(oConfirmButton);
      }
    },

    onNext: function () {
      this._submitScreen();
    },

    _submitScreen: function () {
      const sessionModel = this.getOwnerComponent().getModel("session");
      const sessionId = sessionModel.getProperty("/sessionId");
      const screenModel = this.getView().getModel("screen");
      const screenId = screenModel.getProperty("/screenId");

      // Validate mandatory fields
      const fields = screenModel.getProperty("/fields") || [];
      for (const field of fields) {
        if (field.mandatory && field.inputMode !== "DISPLAY") {
          const value = this.inputData[field.fieldId];
          if (!value || value.trim() === "") {
            this._showMessage(field.label + " is required", "Error");
            return;
          }
        }
      }

      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      // Submit screen
      fetch(apiUrl + "/rf/submitScreen", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          sessionId,
          screenId,
          userInput: this.inputData
        }),
        credentials: "include"
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          if (data.isComplete) {
            this._showMessage("Process complete. Ready to post.", "Success");
          } else {
            // Store new screen data and render
            sessionModel.setProperty("/screenData", data.screenJson);
            sessionModel.setProperty("/currentScreen", data.currentScreen);
            this._buildScreenUI(data.screenJson);
          }
        } else {
          this._showMessage(data.message || "Validation error", "Error");
        }
      })
      .catch(error => {
        console.error("Error submitting screen:", error);
        this._showMessage("Failed to submit screen", "Error");
      });
    },

    onConfirmPost: function () {
      MessageBox.confirm("Do you want to post this transaction?", {
        onClose: (oAction) => {
          if (oAction === MessageBox.Action.OK) {
            this._postTransaction();
          }
        }
      });
    },

    _postTransaction: function () {
      const sessionModel = this.getOwnerComponent().getModel("session");
      const sessionId = sessionModel.getProperty("/sessionId");
      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      fetch(apiUrl + "/rf/postTransaction", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ sessionId }),
        credentials: "include"
      })
      .then(response => response.json())
      .then(data => {
        if (data.success && data.postingResult.success) {
          MessageBox.success(
            "Material Document: " + data.postingResult.materialDocument + "\n" +
            data.postingResult.message,
            {
              onClose: () => {
                this.getOwnerComponent().getRouter().navTo("menu");
              }
            }
          );
        } else {
          MessageBox.error(data.postingResult.message || "Posting failed");
        }
      })
      .catch(error => {
        console.error("Error posting transaction:", error);
        MessageBox.error("Failed to post transaction");
      });
    },

    onClear: function () {
      const screenModel = this.getView().getModel("screen");
      const fields = screenModel.getProperty("/fields") || [];

      fields.forEach(field => {
        if (field.inputMode !== "DISPLAY") {
          const oControl = this.byId("field_" + field.fieldId);
          if (oControl) {
            oControl.setValue("");
          }
        }
      });

      this.inputData = {};
      MessageToast.show("Fields cleared");
    },

    onScan: function () {
      // Focus on first scan field
      const screenModel = this.getView().getModel("screen");
      const fields = screenModel.getProperty("/fields") || [];
      
      for (const field of fields) {
        if (field.inputMode === "SCAN") {
          const oControl = this.byId("field_" + field.fieldId);
          if (oControl) {
            oControl.focus();
            break;
          }
        }
      }
    },

    onNavBack: function () {
      this.getOwnerComponent().getRouter().navTo("menu");
    },

    onExit: function () {
      this.getOwnerComponent().getRouter().navTo("menu");
    },

    _showMessage: function (text, type) {
      const oMessageStrip = this.byId("messageStrip");
      oMessageStrip.setText(text);
      oMessageStrip.setType(type);
      oMessageStrip.setVisible(true);

      setTimeout(() => {
        oMessageStrip.setVisible(false);
      }, 5000);
    },

    _onFunctionKey: function (channel, event, data) {
      if (data.key === "F2") {
        this.onClear();
      } else if (data.key === "F3") {
        this.onNavBack();
      } else if (data.key === "F4") {
        this.onNext();
      } else if (data.key === "F7") {
        this.onScan();
      } else if (data.key === "F8") {
        this.onExit();
      }
    },

    onDestroy: function () {
      this.getOwnerComponent().getEventBus().unsubscribe("rfplatform", "functionKey", this._onFunctionKey, this);
    }
  });
});
