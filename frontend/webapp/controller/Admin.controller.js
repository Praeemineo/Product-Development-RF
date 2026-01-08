sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/m/MessageToast",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageBox"
], function (Controller, MessageToast, JSONModel, MessageBox) {
  "use strict";

  return Controller.extend("com.rfplatform.inventory.controller.Admin", {
    onInit: function () {
      this.getOwnerComponent().getRouter().getRoute("admin").attachPatternMatched(this._onRouteMatched, this);
      
      // Initialize admin model
      const adminModel = new JSONModel({
        processes: [],
        fields: [],
        screens: [],
        mappings: []
      });
      this.getView().setModel(adminModel, "admin");

      this.selectedScreenId = null;
    },

    _onRouteMatched: function () {
      // Check if user is admin
      const sessionModel = this.getOwnerComponent().getModel("session");
      if (sessionModel.getProperty("/user/role") !== "ADMIN") {
        MessageToast.show("Admin access required");
        this.getOwnerComponent().getRouter().navTo("menu");
        return;
      }

      // Load initial data
      this._loadProcesses();
      this._loadFields();
    },

    onTabSelect: function (oEvent) {
      const key = oEvent.getParameter("key");
      
      if (key === "processes") {
        this._loadProcesses();
      } else if (key === "fields") {
        this._loadFields();
      }
    },

    _loadProcesses: function () {
      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      fetch(apiUrl + "/admin/processes", {
        credentials: "include"
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          const adminModel = this.getView().getModel("admin");
          adminModel.setProperty("/processes", data.processes);
        }
      })
      .catch(error => {
        console.error("Error loading processes:", error);
        MessageToast.show("Failed to load processes");
      });
    },

    _loadFields: function () {
      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      fetch(apiUrl + "/admin/fields", {
        credentials: "include"
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          const adminModel = this.getView().getModel("admin");
          adminModel.setProperty("/fields", data.fields);
        }
      })
      .catch(error => {
        console.error("Error loading fields:", error);
        MessageToast.show("Failed to load fields");
      });
    },

    onProcessSelect: function (oEvent) {
      const processId = oEvent.getParameter("selectedItem").getKey();
      this._loadScreens(processId);
    },

    _loadScreens: function (processId) {
      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      fetch(apiUrl + "/admin/processes/" + processId + "/screens", {
        credentials: "include"
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          const adminModel = this.getView().getModel("admin");
          adminModel.setProperty("/screens", data.screens);
        }
      })
      .catch(error => {
        console.error("Error loading screens:", error);
        MessageToast.show("Failed to load screens");
      });
    },

    onScreenSelect: function (oEvent) {
      const oItem = oEvent.getParameter("listItem");
      const oContext = oItem.getBindingContext("admin");
      const screenId = oContext.getProperty("screen_id");
      
      this.selectedScreenId = screenId;
      this.byId("selectedScreenText").setText(screenId);
      
      // Load field mappings
      this._loadFieldMappings(screenId);
    },

    _loadFieldMappings: function (screenId) {
      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      fetch(apiUrl + "/admin/screens/" + screenId + "/fields", {
        credentials: "include"
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          const adminModel = this.getView().getModel("admin");
          adminModel.setProperty("/mappings", data.mappings);
        }
      })
      .catch(error => {
        console.error("Error loading mappings:", error);
        MessageToast.show("Failed to load field mappings");
      });
    },

    onAddFieldToScreen: function () {
      if (!this.selectedScreenId) {
        MessageToast.show("Please select a screen first");
        return;
      }

      MessageBox.information("Field addition dialog would open here. This is a Phase-1 demo.");
    },

    onRemoveField: function (oEvent) {
      const oItem = oEvent.getSource().getParent();
      const oContext = oItem.getBindingContext("admin");
      const fieldId = oContext.getProperty("field_id");

      MessageBox.confirm("Remove this field from the screen?", {
        onClose: (oAction) => {
          if (oAction === MessageBox.Action.OK) {
            this._removeFieldFromScreen(this.selectedScreenId, fieldId);
          }
        }
      });
    },

    _removeFieldFromScreen: function (screenId, fieldId) {
      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      fetch(apiUrl + "/admin/screens/" + screenId + "/fields/" + fieldId, {
        method: "DELETE",
        credentials: "include"
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          MessageToast.show("Field removed successfully");
          this._loadFieldMappings(screenId);
        } else {
          MessageToast.show(data.message || "Failed to remove field");
        }
      })
      .catch(error => {
        console.error("Error removing field:", error);
        MessageToast.show("Failed to remove field");
      });
    },

    onAddField: function () {
      MessageBox.information("Add new field dialog would open here. This is a Phase-1 demo.");
    },

    onNavBack: function () {
      this.getOwnerComponent().getRouter().navTo("menu");
    }
  });
});
