-- tests/test_analytics.lua
local analytics = require("game.platform.analytics")

local seen = {}
_G.poki_sdk = {
	measure = function(category, what, action)
		seen[#seen + 1] = tostring(category) .. ":" .. tostring(what) .. ":" .. tostring(action)
	end,
}

analytics.fight_start("campaign", "office", "park")
analytics.fight_end("campaign", "win")
analytics.shop("buy", "hp")
analytics.ad("offer", "double")

local expected = {
	"fight:start:campaign:office:park",
	"fight:end:campaign:win",
	"shop:buy:hp",
	"ad:offer:double",
}
for i, value in ipairs(expected) do
	if seen[i] ~= value then
		error("event " .. i .. ": expected " .. value .. ", got " .. tostring(seen[i]))
	end
end
_G.poki_sdk = nil

print("test_analytics: OK")
