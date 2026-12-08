-- game/platform/ads.lua
-- Тонкая обёртка над Poki: размещения и пауза живут в poki.lua.
local poki = require("game.platform.poki")

local M = {}

function M.interstitial(on_done)
	poki.commercial_break(on_done)
end

function M.rewarded(on_result)
	poki.rewarded_break(on_result)
end

return M
