-- game/meta/economy.lua
local M = {}

M.HP_COSTS = { 100, 200, 350, 550, 800 }

M.SKINS = {
	default = { cost = 0, color = { 0.95, 0.64, 0.24 }, name = "default" },
	blue = { cost = 150, color = { 0.36, 0.62, 1.0 }, name = "blue" },
	green = { cost = 250, color = { 0.35, 0.85, 0.55 }, name = "green" },
}

function M.hp_cost(level)
	return M.HP_COSTS[(level or 0) + 1]
end

function M.can_buy_hp(p)
	local cost = M.hp_cost(p.hp_level)
	return cost ~= nil and p.coins >= cost
end

function M.buy_hp(p)
	local cost = M.hp_cost(p.hp_level)
	if not cost or p.coins < cost then return false end
	p.coins = p.coins - cost
	p.hp_level = p.hp_level + 1
	return true
end

function M.can_buy_skin(p, id)
	local s = M.SKINS[id]
	if not s or p.skins[id] then return false end
	return p.coins >= s.cost
end

function M.buy_skin(p, id)
	local s = M.SKINS[id]
	if not s or p.skins[id] or p.coins < s.cost then return false end
	p.coins = p.coins - s.cost
	p.skins[id] = true
	p.skin = id
	return true
end

function M.ensure_owned(p, id)
	if p.skins[id] then
		p.skin = id
		return true
	end
	return false
end

return M
