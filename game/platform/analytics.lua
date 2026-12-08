-- game/platform/analytics.lua
-- Один слой событий: Poki measure, если SDK доступен.
local M = {}

function M.event(category, what, action)
	if poki_sdk and type(poki_sdk.measure) == "function" then
		pcall(poki_sdk.measure, category, what, action)
	end
end

function M.fight_start(mode, fighter, arena)
	M.event("fight", "start", tostring(mode) .. ":" .. tostring(fighter) .. ":" .. tostring(arena))
end

function M.fight_end(mode, result)
	M.event("fight", "end", tostring(mode) .. ":" .. tostring(result))
end

function M.shop(kind, what)
	M.event("shop", kind, tostring(what))
end

function M.ad(kind, placement)
	M.event("ad", kind, tostring(placement))
end

return M
