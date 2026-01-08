sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/m/MessageToast",
  "sap/ui/model/json/JSONModel"
], function (Controller, MessageToast, JSONModel) {
  "use strict";

  return Controller.extend("com.rfplatform.inventory.controller.Login", {
    onInit: function () {
      const loginModel = new JSONModel({
        username: "",
        password: ""
      });
      this.getView().setModel(loginModel);
    },

    onLogin: function () {
      const oView = this.getView();
      const oModel = oView.getModel();
      const username = oModel.getProperty("/username");
      const password = oModel.getProperty("/password");

      if (!username || !password) {
        this._showMessage("Please enter username and password", "Error");
        return;
      }

      const configModel = this.getOwnerComponent().getModel("config");
      const apiUrl = configModel.getProperty("/apiUrl");

      // Call login API
      fetch(apiUrl + "/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ username, password }),
        credentials: "include"
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          // Update session model
          const sessionModel = this.getOwnerComponent().getModel("session");
          sessionModel.setProperty("/loggedIn", true);
          sessionModel.setProperty("/user", data.user);

          MessageToast.show("Login successful");

          // Navigate to menu
          this.getOwnerComponent().getRouter().navTo("menu");
        } else {
          this._showMessage(data.message || "Login failed", "Error");
        }
      })
      .catch(error => {
        console.error("Login error:", error);
        this._showMessage("Network error. Please try again.", "Error");
      });
    },

    onExit: function () {
      MessageToast.show("Exiting application");
    },

    _showMessage: function (text, type) {
      const oMessageStrip = this.byId("loginMessage");
      oMessageStrip.setText(text);
      oMessageStrip.setType(type);
      oMessageStrip.setVisible(true);

      setTimeout(() => {
        oMessageStrip.setVisible(false);
      }, 5000);
    }
  });
});
