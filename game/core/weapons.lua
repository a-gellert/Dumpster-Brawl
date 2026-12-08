-- game/core/weapons.lua
-- Экипировка, статы и прочность. Чистая логика без Defold API.
local DB = require("game.data.weapons_db")
local rng = require("game.core.rng")

local M = {}

M.ids = {
	"bottle", "cane", "sausage", "plunger", "rolling_pin", "keyboard",
	"shovel", "rake", "scooter", "avoska", "cardboard", "dumbbell",
}

function M.get(id)
	return DB[id]
end

function M.random_id(r)
	return rng.pick(r, M.ids)
end

function M.equip(f, id)
	local w = DB[id]
	if not w then return nil end
	f.weapon = id
	f.weapon_hits = w.durability
	return w
end

function M.clear(f)
	f.weapon = nil
	f.weapon_hits = 0
end

function M.stats(f, t)
	local w = f.weapon and DB[f.weapon] or nil
	if not w then
		return {
			damage = t.attack.damage,
			range = t.attack.range,
			windup = t.attack.windup,
			recovery = t.attack.recovery,
			knockback = t.attack.knockback,
		}
	end
	return {
		damage = w.damage,
		range = w.range,
		windup = w.windup,
		recovery = w.recovery,
		knockback = w.knockback,
	}
end

function M.consume(f)
	if not f.weapon then return false end
	f.weapon_hits = (f.weapon_hits or 0) - 1
	if f.weapon_hits <= 0 then
		M.clear(f)
		return true
	end
	return false
end

return M
