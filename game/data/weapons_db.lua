-- game/data/weapons_db.lua
-- Оружие v1. Числа — стартовые, тюнятся после fun-теста.
-- sfx: материал звука удара (assets/sfx/hit_<sfx>.wav): wood | metal | soft | glass.
return {
	bottle = {
		sfx = "glass",
		damage = 12, range = 190, windup = 0.20, recovery = 0.26,
		durability = 3, knockback = 240, length = 70, thickness = 16,
		color = { 0.45, 0.75, 0.95 },
	},
	cane = {
		sfx = "wood",
		damage = 10, range = 220, windup = 0.22, recovery = 0.28,
		durability = 5, knockback = 200, length = 100, thickness = 10,
		color = { 0.62, 0.42, 0.24 },
	},
	sausage = {
		sfx = "soft",
		damage = 14, range = 180, windup = 0.24, recovery = 0.30,
		durability = 4, knockback = 260, length = 80, thickness = 22,
		color = { 0.86, 0.32, 0.28 },
	},
	plunger = {
		sfx = "soft",
		damage = 16, range = 180, windup = 0.30, recovery = 0.30,
		durability = 4, knockback = 280, length = 85, thickness = 16,
		color = { 0.72, 0.22, 0.18 },
	},
	rolling_pin = {
		sfx = "wood",
		damage = 22, range = 150, windup = 0.42, recovery = 0.36,
		durability = 5, knockback = 320, length = 95, thickness = 24,
		color = { 0.78, 0.62, 0.42 },
	},
	keyboard = {
		sfx = "wood",
		damage = 8, range = 150, windup = 0.14, recovery = 0.18,
		durability = 2, knockback = 160, length = 75, thickness = 14,
		color = { 0.18, 0.18, 0.22 },
	},
	shovel = {
		sfx = "metal",
		damage = 18, range = 210, windup = 0.36, recovery = 0.34,
		durability = 4, knockback = 280, length = 90, thickness = 16,
		color = { 0.55, 0.40, 0.25 },
	},
	rake = {
		sfx = "metal",
		damage = 15, range = 190, windup = 0.32, recovery = 0.30,
		durability = 3, knockback = 240, length = 80, thickness = 14,
		color = { 0.45, 0.45, 0.45 },
	},
	scooter = {
		sfx = "metal",
		damage = 20, range = 210, windup = 0.40, recovery = 0.36,
		durability = 3, knockback = 300, length = 100, thickness = 16,
		color = { 0.20, 0.70, 0.85 },
	},
	avoska = {
		sfx = "soft",
		damage = 10, range = 180, windup = 0.26, recovery = 0.28,
		durability = 2, knockback = 200, length = 70, thickness = 20,
		color = { 0.80, 0.72, 0.45 },
	},
	cardboard = {
		sfx = "soft",
		damage = 6, range = 170, windup = 0.20, recovery = 0.24,
		durability = 2, knockback = 150, length = 80, thickness = 20,
		color = { 0.62, 0.48, 0.30 },
	},
	dumbbell = {
		sfx = "metal",
		damage = 24, range = 150, windup = 0.48, recovery = 0.40,
		durability = 4, knockback = 340, length = 70, thickness = 22,
		color = { 0.25, 0.25, 0.28 },
	},
}
