sap.ui.define([
  "sap/ui/core/UIComponent",
  "sap/ui/model/json/JSONModel"
], function (UIComponent, JSONModel) {
  "use strict";

  return UIComponent.extend("com.rfplatform.inventory.Component", {
    metadata: {
      manifest: "json"
    },

    init: function () {
      // Call parent init
      UIComponent.prototype.init.apply(this, arguments);

      // Create global models
      const sessionModel = new JSONModel({
        loggedIn: false,
        user: null,
        sessionId: null,
        processId: null,
        currentScreen: null
      });
      this.setModel(sessionModel, "session");

      const configModel = new JSONModel({
        apiUrl: "/api"
      });
      this.setModel(configModel, "config");

      // Initialize router
      this.getRouter().initialize();

      // Setup keyboard event handlers for function keys
      this._setupFunctionKeys();
    },

    _setupFunctionKeys: function () {
      const that = this;
      document.addEventListener("keydown", function (event) {
        // F2 = Clear
        if (event.key === "F2") {
          event.preventDefault();
          that.getEventBus().publish("rfplatform", "functionKey", { key: "F2" });
        }
        // F3 = Back
        else if (event.key === "F3") {
          event.preventDefault();
          that.getEventBus().publish("rfplatform", "functionKey", { key: "F3" });
        }
        // F4 = Next/Submit
        else if (event.key === "F4") {
          event.preventDefault();
          that.getEventBus().publish("rfplatform", "functionKey", { key: "F4" });
        }
        // F7 = Scan
        else if (event.key === "F7") {
          event.preventDefault();
          that.getEventBus().publish("rfplatform", "functionKey", { key: "F7" });
        }
        // F8 = Exit/Logout
        else if (event.key === "F8") {
          event.preventDefault();
          that.getEventBus().publish("rfplatform", "functionKey", { key: "F8" });
        }
      });
    }
  });
});
