-- game/data/tuning.lua
-- Единственный источник чисел боевой математики.
return {
	lean = {
		max_angle = 20,
		hard_limit = 40,
		omega = 4.0,
		stiffness = 26,
		damping = 6.0,
		deadzone = 5,
	},
	jump = {
		speed = 620,
		gravity = 1350,
		landing_kick = 140,
	},
	attack = {
		windup = 0.18,
		active = 0.08,
		recovery = 0.25,
		range = 170,
		damage = 8,
		knockback = 220,
		hit_interval = 0.38,
		spin_speed = 700,
		hit_pad = 48,
	},
	stamina = {
		max = 100,
		drain = 45,
		regen = 24,
		exhaust_time = 1.0,
		min_start = 8,
	},
	hit = {
		impulse = 120,
		topple_angle = 15,
		stun = 1.5,
		ragdoll = 0.55,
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
		reaction = 0.32,
		range = 160,
		jump_chance = 0.35,
	},
}
