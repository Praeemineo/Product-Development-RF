sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/m/MessageToast",
  "sap/ui/model/json/JSONModel"
], function (Controller, MessageToast, JSONModel) {
  "use strict";

  return Controller.extend("com.rfplatform.inventory.controller.Menu", {
    onInit: function () {
      this.getOwnerComponent().getRouter().getRoute("menu").attachPatternMatched(this._onRouteMatched, this);
      
      // Subscribe to function key events
      this.getOwnerComponent().getEventBus().subscribe("rfplatform", "functionKey", this._onFunctionKey, this);
    },

    _onRouteMatched: function () {
      // Check if user is logged in
      const sessionModel = this.getOwnerComponent().getModel("session");
      if (!sessionModel.getProperty("/loggedIn")) {
        this.getOwnerComponent().getRouter().navTo("login");
        return;
      }

      // Load processes
      this._loadProcesses();
    },

    _loadProcesses: function () {
      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      fetch(apiUrl + "/rf/processes", {
        credentials: "include"
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          const processModel = new JSONModel({ processes: data.processes });
          this.getView().setModel(processModel);
        }
      })
      .catch(error => {
        console.error("Error loading processes:", error);
        MessageToast.show("Failed to load transactions");
      });
    },

    onTransactionSelect: function (oEvent) {
      const oItem = oEvent.getParameter("listItem");
      const oContext = oItem.getBindingContext();
      const processId = oContext.getProperty("process_id");
      
      this._startProcess(processId);
    },

    onSelect: function () {
      const oList = this.byId("transactionList");
      const oSelectedItem = oList.getSelectedItem();
      
      if (oSelectedItem) {
        const oContext = oSelectedItem.getBindingContext();
        const processId = oContext.getProperty("process_id");
        this._startProcess(processId);
      } else {
        MessageToast.show("Please select a transaction");
      }
    },

    _startProcess: function (processId) {
      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      fetch(apiUrl + "/rf/startProcess", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ processId }),
        credentials: "include"
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          // Update session
          const sessionModel = this.getOwnerComponent().getModel("session");
          sessionModel.setProperty("/sessionId", data.sessionId);
          sessionModel.setProperty("/processId", data.processId);
          sessionModel.setProperty("/currentScreen", data.currentScreen);

          // Navigate to RF screen
          this.getOwnerComponent().getRouter().navTo("rfscreen", {
            screenJson: JSON.stringify(data.screenJson)
          });
        } else {
          MessageToast.show(data.message || "Failed to start process");
        }
      })
      .catch(error => {
        console.error("Error starting process:", error);
        MessageToast.show("Failed to start transaction");
      });
    },

    onAdminPress: function () {
      this.getOwnerComponent().getRouter().navTo("admin");
    },

    onClear: function () {
      const oList = this.byId("transactionList");
      oList.removeSelections();
    },

    onLogout: function () {
      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      fetch(apiUrl + "/auth/logout", {
        method: "POST",
        credentials: "include"
      })
      .then(() => {
        const sessionModel = this.getOwnerComponent().getModel("session");
        sessionModel.setProperty("/loggedIn", false);
        sessionModel.setProperty("/user", null);
        
        MessageToast.show("Logged out successfully");
        this.getOwnerComponent().getRouter().navTo("login");
      })
      .catch(error => {
        console.error("Logout error:", error);
      });
    },

    _onFunctionKey: function (channel, event, data) {
      if (data.key === "F2") {
        this.onClear();
      } else if (data.key === "F4") {
        this.onSelect();
      } else if (data.key === "F8") {
        this.onLogout();
      }
    },

    onExit: function () {
      this.getOwnerComponent().getEventBus().unsubscribe("rfplatform", "functionKey", this._onFunctionKey, this);
    }
  });
});
