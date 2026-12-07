#ifndef CHROME_BROWSER_UI_WEBUI_HISTORY_SONECT_HISTORY_HANDLER_H_
#define CHROME_BROWSER_UI_WEBUI_HISTORY_SONECT_HISTORY_HANDLER_H_

#include <memory>

namespace content {
class WebUIMessageHandler;
}

std::unique_ptr<content::WebUIMessageHandler> CreateSonectHistoryHandler();

#endif  // CHROME_BROWSER_UI_WEBUI_HISTORY_SONECT_HISTORY_HANDLER_H_
