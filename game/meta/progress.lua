-- game/meta/progress.lua
local save = require("game.platform.save")

local M = {}

M.VERSION = 1
M.BASE_HP = 100
M.HP_PER_LEVEL = 10
M.MAX_HP_LEVEL = 5

function M.new()
	return {
		version = M.VERSION,
		coins = 0,
		hp_level = 0,
		segment = 1,
		fight = 1,
		wins = 0,
		skins = { default = true },
		skin = "default",
		fighter = "office",
		completed = false,
	}
end

local function normalize(p)
	if type(p) ~= "table" then return M.new() end
	p.version = tonumber(p.version) or 1
	p.coins = math.max(0, math.floor(tonumber(p.coins) or 0))
	p.hp_level = math.max(0, math.min(M.MAX_HP_LEVEL, math.floor(tonumber(p.hp_level) or 0)))
	p.segment = math.max(1, math.min(6, math.floor(tonumber(p.segment) or 1)))
	p.fight = math.max(1, math.min(5, math.floor(tonumber(p.fight) or 1)))
	p.wins = math.max(0, math.floor(tonumber(p.wins) or 0))
	if type(p.skins) ~= "table" then p.skins = { default = true } end
	p.skins.default = true
	if type(p.skin) ~= "string" or not p.skins[p.skin] then p.skin = "default" end
	if type(p.fighter) ~= "string" then p.fighter = "office" end
	p.completed = p.completed == true
	return p
end

function M.load()
	return normalize(save.load("progress"))
end

function M.save(p)
	return save.save("progress", normalize(p))
end

function M.max_hp(p)
	return M.BASE_HP + M.HP_PER_LEVEL * (p.hp_level or 0)
end

return M
