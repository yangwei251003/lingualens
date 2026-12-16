const $ = id => document.getElementById(id);

function isVideo(tab) {
  if (!Number.isInteger(tab?.id) || !tab.url) return false;
  try {
    const url = new URL(tab.url);
    if (url.origin === 'https://www.youtube.com') {
      return (url.pathname === '/watch' && !!url.searchParams.get('v')?.trim()) ||
             /^\/shorts\/[^/]+\/?$/.test(url.pathname);
    }
    return url.origin === 'https://www.bilibili.com' && /^\/video\/[^/]+\/?$/.test(url.pathname);
  } catch {
    return false;
  }
}

async function send(type, extra = {}) {
  if (type === 'toggle' || type === 'record') {
    const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
    if (!isVideo(tab)) throw Error('请先打开 YouTube 或哔哩哔哩的视频播放页，再试一次。');
    extra.tabId = tab.id;
  }
  const result = await chrome.runtime.sendMessage({type, ...extra});
  if (!result?.ok) throw Error(result?.error || '操作失败');
  return result.value;
}

function act(id, fn) {
  $(id).onclick = async () => {
    $('status').textContent = '';
    try {
      await fn();
    } catch (error) {
      $('status').textContent = /receiving end does not exist|could not establish connection|message port closed/i.test(error.message)
        ? '视频侧栏尚未连接。请刷新视频页，等待播放器加载完成后重新打开扩展。'
        : error.message;
    }
  };
}

act('toggle', () => send('toggle'));
act('record', async () => {
  if (!$('consent').checked) throw Error('请先同意本次音频上传');
  $('record').disabled = true;
  try {
    await send('record');
    $('status').textContent = '正在录制。30秒后自动停止并转写，可提前结束或丢弃。不要跳转或换视频。';
  } finally {
    $('record').disabled = false;
  }
});
act('stop', () => send('stopRecord'));
act('cancel', () => send('stopRecord', {discard: true}));
act('settings', () => chrome.runtime.openOptionsPage());
