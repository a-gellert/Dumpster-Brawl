-- Звуки: тонкая обёртка над sound.play.
--   * высота каждого проигрывания чуть плавает (±8 %) — один сэмпл не звучит как сэмпл;
--   * один и тот же звук не чаще раза в 40 мс — серия событий не превращается в кашу;
--   * «лесенка»: серия ударов в одной очереди звучит всё выше (сброс — audio.reset_ladder);
--   * общий выключатель (настройки) и временное глушение (реклама, скрытая вкладка).
-- Компоненты звуков — main:/audio#<имя> (генерирует tools/gen_sfx.js).
local M = {}

M.URL = "main:/audio#"
M.COOLDOWN = 0.04
M.JITTER = 0.08

local enabled = true
local muted = {} -- причины временного глушения
local last = {}
local ladder = 0

local function now()
	if socket and socket.gettime then return socket.gettime() end
	return os.clock()
end

local function apply_gain()
	if not sound or not sound.set_group_gain then return end
	local any_mute = false
	for _ in pairs(muted) do any_mute = true end
	pcall(sound.set_group_gain, hash("master"), (enabled and not any_mute) and 1 or 0)
end

function M.set_enabled(on)
	enabled = on and true or false
	apply_gain()
end

function M.is_enabled() return enabled end

-- временное глушение по причине ("ad", "focus"); настройку игрока не трогает
function M.mute(reason, on)
	muted[reason] = on and true or nil
	apply_gain()
end

function M.reset_ladder() ladder = 0 end

-- opts: gain, pitch (множитель), ladder (true — поднять ступень), jitter
function M.play(name, opts)
	if not enabled or not sound or not sound.play then return end
	for _ in pairs(muted) do return end
	opts = opts or {}
	local t = now()
	if last[name] and t - last[name] < M.COOLDOWN then return end
	last[name] = t
	local pitch = opts.pitch or 1
	if opts.ladder then
		pitch = pitch * (1 + math.min(ladder, 8) * 0.045)
		ladder = ladder + 1
	end
	local j = opts.jitter or M.JITTER
	pitch = pitch * (1 + (math.random() * 2 - 1) * j) -- случайность только для звука
	pcall(sound.play, M.URL .. name, { gain = opts.gain or 1, speed = pitch })
end

return M
