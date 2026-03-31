const PLATFORM_NAME = "instagram";
const BUTTON_ATTRIBUTE = "data-grabclip-button";

const PLATFORM_INFO = {
  name: PLATFORM_NAME,
  displayName: 'Instagram',
  domains: ['instagram.com'],
  needCookie: false,
  analyzer: null,
};

// Button configuration constants
const PARAMS = {
  NORMAL: {
    size: "30px",
    svgSize: "20px",
    margin: {
      top: "0px",
      right: "0px",
      bottom: "20px",
      left: "0px",
    },
  },
  MINI: {
    size: "24px",
    svgSize: "14px",
    margin: {
      top: "0px",
      right: "10px",
      bottom: "0px",
      left: "0px",
    },
  },
};

// DOM selectors
const SELECTORS = {
  SECTION: 'section',
  HTML_DIV: 'div[class*="html-div"]',
  ARTICLE: 'article',
  SAVE_SVG: 'svg polygon[points="20 21 12 13.44 4 21 4 3 20 3 20 21"]',
  VIDEO_LINK: 'a[href*="/p/"]',
};

class InstagramAnalyzer extends window.BaseAnalyzer {
  constructor() {
    super(PLATFORM_NAME);
    this.observer = null;
  }


  extractVideoPageInfo(button=null) {
    let curPageUrl = window.location.href;
      
    if (button) {
      const article = button.closest(SELECTORS.ARTICLE);
      if (article) {
        const link = article.querySelector(SELECTORS.VIDEO_LINK);
        if (link) {
          curPageUrl = link.href;
        }
      } 
    }
    
    return {
      platform: PLATFORM_NAME,
      url: curPageUrl
    };
  }

  
  addGrabClipButton() {
    console.debug(`[${PLATFORM_NAME}] Starting addGrabClipButton`);

    try {
      const url = window.location.href;
      console.debug(`[${PLATFORM_NAME}] Current URL: ${url}`);
      
      const saveSvgs = document.querySelectorAll(SELECTORS.SAVE_SVG);
      if (saveSvgs.length === 0) {
        console.debug(`[${PLATFORM_NAME}] Save SVG element not found on video page`);
        return false;
      }

      // 循环所有save SVG
      saveSvgs.forEach((svg) => {
        const article = svg.closest(SELECTORS.ARTICLE);
        if (article) {
          const link = article.querySelector(SELECTORS.VIDEO_LINK);
          if (!link) {
            console.log(`[${PLATFORM_NAME}] No video link found`);
            return;
          }
      
          let parentDiv = svg.closest(SELECTORS.SECTION);
          if (!parentDiv) {
            console.log(`[${PLATFORM_NAME}] No parent div found`);
            return;
          };

          if (parentDiv.firstChild.tagName === 'DIV') {
            parentDiv = parentDiv.firstChild;
          }
        
          if (parentDiv.querySelector(`button[${BUTTON_ATTRIBUTE}]`)) {
            console.log(`[${PLATFORM_NAME}] GrabClip button already exists`);
            return;
          }

          const button = this.createGrabClipButton(PLATFORM_INFO, PARAMS.MINI);
          parentDiv.insertBefore(button, parentDiv.firstChild);    
          console.log(`[${PLATFORM_NAME}] Successfully added GrabClip button to video page`);
          return;      
        }
        // end if article
        
        const parentDiv = svg.closest(SELECTORS.HTML_DIV);
        if (parentDiv) {
          const toolbarDiv = parentDiv.parentElement;
          if (!toolbarDiv) {
            console.log(`[${PLATFORM_NAME}] No toolbar div found`);
            return;
          }
        
          if (toolbarDiv.querySelector(`button[${BUTTON_ATTRIBUTE}]`)) {
            console.log(`[${PLATFORM_NAME}] GrabClip button already exists`);
            return;
          }

          const button = this.createGrabClipButton(PLATFORM_INFO, PARAMS.NORMAL);
          toolbarDiv.insertBefore(button, toolbarDiv.firstChild);  
          console.log(`[${PLATFORM_NAME}] Successfully added GrabClip button to video page`);
          return;      
        };
        // end if parentDiv

        console.log(`[${PLATFORM_NAME}] Not supported`);
      })

      return true;
    } catch (error) {
      console.error(`[${PLATFORM_NAME}] Error adding GrabClip button:`, error);
    }

    return false;
  }

  insertDownloadButton() {
    console.info(`[${PLATFORM_NAME}] Initializing insertDownloadButton`);

    this.addGrabClipButton();

    this.configureObserver({
      selectors: [
        SELECTORS.SAVE_SVG,
      ],
    });

    this.initMutationObserver();
    console.info(`[${PLATFORM_NAME}] Mutation observer initialized`);
  }
}

PLATFORM_INFO.analyzer = InstagramAnalyzer;
window.PLATFORMS = {
  ...window.PLATFORMS,
  [PLATFORM_NAME]: PLATFORM_INFO,
};
console.info(`[${PLATFORM_NAME}] Analyzer module loaded and registered`);
