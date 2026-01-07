// 定义平台配置
const PLATFORMS = {
  instagram: {
    name: 'instagram',
    displayName: 'Instagram',
    domains: ['instagram.com'],
    cookieKeys: [
      {
        name: 'sessionid',
        paramName: 'sessionid'
      }
    ],
    needCookie: true
  }
};


// 背景脚本，处理插件的后台任务和消息通信
// 监听插件安装事件
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('Plugin installed or updated:', details);

  // 安装时的初始化操作
  if (details.reason === 'install') {
    console.log('Plugin installed version:', chrome.runtime.getManifest().version);
    // 可以在这里设置初始配置
  }
  else if (details.reason === 'update') {
    console.log('Plugin updated to version:', chrome.runtime.getManifest().version);
  }
});


// 监听请求发送事件，用于从请求头中获取cookies
chrome.webRequest.onSendHeaders.addListener(async (details) => {
    const platform = getPlatformFromUrl(details.url);

    // 只处理支持的平台
    if (!platform || !platform.needCookie) {
      return;
    }

    // 只处理POST和GET请求
    if (details.method !== "POST" && details.method !== "GET") {
      return;
    }

    // 检查是否跳过捕获
    if (await shouldSkipCapture(platform)) {
      return;
    }

    // 尝试从请求头获取Cookie
    if (details.requestHeaders) {
      for (const header of details.requestHeaders) {
        if (header.name.toLowerCase() === "cookie") {
          // 保存Cookie
          await saveCookieData(platform, header.value);
          break;
        }
      }
    }
  },
  {
    urls: generateUrlPatterns(),
    types: ['main_frame', 'xmlhttprequest']
  },
  ["requestHeaders", "extraHeaders"]
);


async function saveCookieData(platform, cookie) {
  // 拆分cookie，生成字典
  const cookieDict = {};
  // 遍历每个键值对
  cookie.split(';').forEach(pair => {
    // 去除首尾空格
    const trimmedPair = pair.trim();
    if (!trimmedPair)
      return;

    // 按第一个等号分割成键和值（处理值中可能包含等号的情况）
    const [key, ...valueParts] = trimmedPair.split('=');
    const value = valueParts.join('=');
    // 添加到字典中
    if (platform.cookieKeys.some(cookieKey => cookieKey.name === key)) {
      cookieDict[key] = value;
    }
  });

  // 如果没有有效cookie，直接返回
  if (Object.keys(cookieDict).length === 0) {
    return;
  }

  // 获取已经保存的cookie数据
  const result = await chrome.storage.local.get([`cookieData_${platform.name}`]);
  const existingData = result[`cookieData_${platform.name}`] || {};

  // 合并已存在的cookie字典数据
  const mergedCookies = { ...existingData.cookies, ...cookieDict };

  const cookieData = {
    service: platform.name,
    timestamp: Date.now(),
    cookies: mergedCookies
  };
  await chrome.storage.local.set({
    [`cookieData_${platform.name}`]: cookieData
  });

  console.log(`${platform.name}: Cookie saved successfully! Cookies:`, mergedCookies);
}


async function shouldSkipCapture(platform) {
  const result = await chrome.storage.local.get([`cookieData_${platform.name}`]);
  const existingData = result[`cookieData_${platform.name}`];

  if (!existingData) {
    return false;
  }

  // 判断是否已经获取了全部需要的cookie键值对
  const allCookiesFound = platform.cookieKeys.every(cookieKey =>
    existingData.cookies[cookieKey.name] !== undefined
  );

  if (!allCookiesFound) {
    return false;
  }

  const now = Date.now();
  const FIVE_MINUTES = 5 * 60 * 1000;
  const shouldSkip = (now - existingData.timestamp) < FIVE_MINUTES;

  if (shouldSkip) {
    console.debug(`${platform.name}: Already captured within 5 minutes, skipping. exist data:${Object.keys(existingData.cookies)}`);
  }
  return shouldSkip;
}


// 生成所有支持的URL模式
function generateUrlPatterns() {
  const patterns = [];

  for (const platform of Object.values(PLATFORMS)) {
    if (!platform.needCookie)
      continue;

    for (const domain of platform.domains) {
      patterns.push(`https://*.${domain}/*`);
    }
  }
  return patterns;
}


function getPlatformFromUrl(url) {
  if (!url || !url.startsWith('http')) {
    return null;
  }
  try {
    const hostname = new URL(url).hostname;
    for (const platform of Object.values(PLATFORMS)) {
      if (platform.domains.some(domain => 
        hostname === domain || hostname.endsWith(`.${domain}`)
      )) {
        return platform;
      }
    }
    return null;
  } catch (error) {
    console.error(`Error parsing URL ${url}:`, error);
    return null;
  }
}


function getLangCode() {
  const supportLangCodes = ["zh", "en", "bn", "cs", "de", "es", "ru", "it", "ms", "nl", "fr", "tl", "id", "vi", "pt", "pl", "tr", "uk", "fa", "hi", "lo", "my", "th", "ja", "ko", "zh-HK"];
  let uiLanguage = chrome.i18n.getUILanguage();

  // 兼容处理
  uiLanguage = uiLanguage.replace("_", "-")

  const lowerCaseLang = uiLanguage.toLowerCase();
  if (lowerCaseLang.startsWith("zh-")) {
    if (lowerCaseLang.endsWith("cn")) {
      return "zh"
    }
    else {
      return uiLanguage
    }
  }
  
  uiLanguage = uiLanguage.substring(0, 2);
  if (supportLangCodes.includes(uiLanguage)) {
    return uiLanguage;
  } else {
    return "en";
  }
}


// 处理视频分析逻辑的统一函数
async function handleVideoPageAnalysis(tab, platform) {
  try {
    // Get video info from content script
    const response = await chrome.tabs.sendMessage(tab.id, {
      platformName: platform.name,
      action: "extractVideoPageInfo",
    });

    console.log("Response from content script:", response);
    let videoPageInfo = null;
    if (response && response.success && response.data && response.data.url) {
      videoPageInfo = response.data;
      console.log("Got video page info:", videoPageInfo);

      // Open GrapClip in new tab
      const langCode = getLangCode();

      // 在回调内部构建URL并打开新窗口
      let targetUrl = `https://grabclip.com/${platform.name}/${langCode}/?url=${encodeURIComponent(videoPageInfo.url)}`;

      if (platform.needCookie) {
        const urlParams = [];
        const cookieDataKey = `cookieData_${platform.name}`;
        const cookieData = await chrome.storage.local.get([cookieDataKey]);
        const storageCookieDict = cookieData[cookieDataKey]?.cookies || {};

        if (storageCookieDict && Object.keys(storageCookieDict).length > 0) {
          platform.cookieKeys.forEach((element) => {
            if (storageCookieDict[element.name]) {
              urlParams.push(`${element.paramName}=${encodeURIComponent(storageCookieDict[element.name])}`);
            }
          });
        }
        // 添加urlParams到URL
        if (urlParams.length > 0) {
          targetUrl += `&${urlParams.join('&')}`;
        }
      }

      chrome.tabs.create({
        url: targetUrl,
        active: true,
      }, (newTab) => {
        console.log("Opened in new tab:", newTab.id);
      });
      return { success: true };
    } else {
      console.log("Failed to get video page info:", response?.error || "Unknown error");
      return { success: false, error: response?.error || "Unknown error" };
    }
  } catch (error) {
    console.error("Error handling video analysis:", error);
    return { success: false, error: error.message };
  }
}

// Listen for extension icon click
chrome.action.onClicked.addListener(async (tab) => {
  console.log("Extension icon clicked on tab:", tab.id, tab.url);

  let platform = getPlatformFromUrl(tab.url);
  if (!platform) {
    console.log('Unsupported platform or invalid URL:', tab.url);
    return;
  }

  const analysisResult = await handleVideoPageAnalysis(tab, platform);
  console.log("Analysis result:", analysisResult);
});

// 监听来自内容脚本的消息
chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  console.log("Message received in background:", message);
  const { action, platformName, tabUrl } = message;
  
  if (action === 'buttonClicked' && platformName && sender.tab) {
    console.log('Page button clicked for platform:', platformName);
    
    // 验证平台是否支持
    const platform = Object.values(PLATFORMS).find(p => p.name === platformName);
    if (!platform) {
      console.log('Unsupported platform:', platformName);
      sendResponse({ success: false, error: 'Unsupported platform' });
      return true;
    }
    
    // 处理视频分析
    const analysisResult = await handleVideoPageAnalysis(sender.tab, platform);
    sendResponse(analysisResult);
    return true;
  }
  
  return false;
});
