-- game/data/tuning.lua
-- Единственный источник чисел боевой математики.
return {
	lean = {
		max_angle = 24,
		omega = 4.19,
		stiffness = 18,
		damping = 3.2,
		deadzone = 5,
	},
	jump = {
		vx = 260,
		vy = 520,
		gravity = 1600,
		landing_kick = 120,
	},
	attack = {
		windup = 0.18,
		active = 0.08,
		recovery = 0.25,
		recoil = 120,
		range = 170,
		damage = 8,
		knockback = 220,
	},
	hit = {
		impulse = 140,
		topple_angle = 25,
		stun = 1.5,
	},
	fight = {
		hp = 100,
		timer = 60,
	},
	arena = {
		width = 1600,
		height = 900,
		ground = 200,
		min_x = 120,
		max_x = 1480,
	},
	bot = {
		reaction = 0.28,
		range = 160,
		jump_chance = 0.35,
	},
}
