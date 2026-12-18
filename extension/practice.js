(() => {
  const examples = [
    ['Could we slow down a little?', '能稍微慢一点吗？把 slow down 连起来读。'],
    ['I missed the last word.', '我没听清最后一个词。重读 last。'],
    ['Let me try that again.', '让我再试一遍。把 try 和 that 放在同一节奏里。']
  ]
  const byId = id => document.getElementById(id)
  const engine = window.speechSynthesis
  let index = 0
  let active
  function notice(text) { byId('speech-note').textContent = text }
  function stop() {
    if (!active) return
    active = null
    engine.cancel()
  }
  function draw() {
    stop()
    byId('phrase').textContent = examples[index][0]
    byId('translation').textContent = ''
    byId('advance').textContent = index === 2 ? '完成，重新练习' : '跟读完，下一句'
    notice('第 ' + (index + 1) + ' 句 / 3')
  }
  byId('advance').onclick = () => { index = (index + 1) % examples.length; draw() }
  byId('reveal').onclick = () => { byId('translation').textContent = examples[index][1] }
  byId('say').onclick = () => {
    stop()
    const voice = engine?.getVoices().find(v => v.localService && /^en(-|_|$)/i.test(v.lang))
    if (!voice) return notice('未找到本机英语音色，可自行朗读或稍后再试。')
    const audio = new SpeechSynthesisUtterance(examples[index][0])
    active = audio
    audio.voice = voice
    audio.lang = voice.lang
    audio.rate = 0.85
    audio.onend = () => { if (active === audio) { active = null; notice('轮到你跟读。') } }
    audio.onerror = () => { if (active === audio) { active = null; notice('朗读未完成，请自行跟读。') } }
    notice('本机示范中…')
    engine.speak(audio)
  }
  window.addEventListener('pagehide',stop)
  draw()
})()
