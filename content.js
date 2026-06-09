(function () {
  'use strict';

  // ==========================================
  // Kimi Chat Navigator - Content Script
  // Only navigates USER messages, styled to match Kimi
  // ==========================================

  const CONFIG = {
    sidebarWidth: 260,
    maxPreviewLength: 80,
    observerThrottleMs: 150,
  };

  let sidebar = null;
  let navList = null;
  let toggleBtn = null;
  let isSidebarVisible = true;
  // Each message: { id, archerId, text, index }
  // archerId = Kimi's data-archer-id attribute (stable across virtual scroll)
  let userMessages = [];
  let currentActiveIndex = -1;

  let throttleTimer = null;

  const SELECTORS = {
    mainScroll: '.chat-detail-main',
    messageList: '.chat-content-list',
    messageItem: '.chat-content-item',
    userMessage: '.chat-content-item-user',
    contentBox: '.segment-content-box',
    chatPage: '.chat-page',
  };

  // ==========================================
  // Utility Functions
  // ==========================================

  function throttle(fn, ms) {
    return function (...args) {
      if (throttleTimer) return;
      throttleTimer = setTimeout(() => {
        throttleTimer = null;
      }, ms);
      fn.apply(this, args);
    };
  }

  function truncate(str, maxLen) {
    if (!str) return '';
    str = str.replace(/\s+/g, ' ').trim();
    return str.length > maxLen ? str.slice(0, maxLen) + '…' : str;
  }

  function getMessageText(element) {
    const contentBox = element.querySelector(SELECTORS.contentBox);
    if (!contentBox) return '';
    return contentBox.textContent || '';
  }

  // ==========================================
  // Core Logic: Extract ONLY User Messages
  // ==========================================

  function extractUserMessages() {
    const list = document.querySelector(SELECTORS.messageList);
    if (!list) {
      userMessages = [];
      return;
    }

    const items = list.querySelectorAll(SELECTORS.messageItem);
    const newMessages = [];
    let userIndex = 0;

    items.forEach((item) => {
      // Only extract user messages — require BOTH the class AND a .segment-user child
      // This is more precise than class alone
      if (!item.classList.contains('chat-content-item-user')) return;
      if (!item.querySelector('.segment.segment-user')) return;

      const text = getMessageText(item);
      const archerId = item.dataset.archerId || item.dataset.id || '';

      newMessages.push({
        id: `user-${userIndex}-${Date.now()}`,
        archerId: archerId,
        text: truncate(text, CONFIG.maxPreviewLength),
        fullText: text,
        index: userIndex,
      });
      userIndex++;
    });

    userMessages = newMessages;
  }

  // ==========================================
  // Real-time DOM Lookup
  // ==========================================

  function findMessageElement(msg) {
    const list = document.querySelector(SELECTORS.messageList);
    if (!list) return null;

    // Strategy 1: Find by archer-id (most reliable)
    if (msg.archerId) {
      const byId = list.querySelector(`[data-archer-id="${msg.archerId}"]`);
      if (byId) return byId;
    }

    // Strategy 2: Find by index in current DOM
    const items = list.querySelectorAll(SELECTORS.userMessage);
    return items[msg.index] || null;
  }

  // ==========================================
  // Sidebar UI
  // ==========================================

  function createSidebar() {
    if (sidebar) return;

    sidebar = document.createElement('div');
    sidebar.id = 'kimi-navigator-sidebar';
    sidebar.className = 'kimi-navigator-sidebar';

    const header = document.createElement('div');
    header.className = 'kimi-nav-header';

    const title = document.createElement('span');
    title.className = 'kimi-nav-title';
    title.textContent = '消息导航';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'kimi-nav-close';
    closeBtn.innerHTML = '✕';
    closeBtn.title = '隐藏导航栏';
    closeBtn.addEventListener('click', hideSidebar);

    header.appendChild(title);
    header.appendChild(closeBtn);

    navList = document.createElement('div');
    navList.className = 'kimi-nav-list';

    const emptyState = document.createElement('div');
    emptyState.className = 'kimi-nav-empty';
    emptyState.textContent = '暂无消息';
    navList.appendChild(emptyState);

    sidebar.appendChild(header);
    sidebar.appendChild(navList);

    document.body.appendChild(sidebar);
  }

  function createToggleButton() {
    if (toggleBtn) return;

    toggleBtn = document.createElement('button');
    toggleBtn.id = 'kimi-navigator-toggle';
    toggleBtn.className = 'kimi-navigator-toggle';
    toggleBtn.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>';
    toggleBtn.title = '显示消息导航';
    toggleBtn.addEventListener('click', showSidebar);

    document.body.appendChild(toggleBtn);
  }

  function hideSidebar() {
    isSidebarVisible = false;
    if (sidebar) sidebar.classList.add('hidden');
    if (toggleBtn) toggleBtn.classList.remove('hidden');
    adjustChatLayout(false);
  }

  function showSidebar() {
    isSidebarVisible = true;
    if (sidebar) sidebar.classList.remove('hidden');
    if (toggleBtn) toggleBtn.classList.add('hidden');
    adjustChatLayout(true);
  }

  function adjustChatLayout(showSidebar) {
    const chatPage = document.querySelector(SELECTORS.chatPage);
    if (!chatPage) return;

    if (showSidebar) {
      chatPage.style.marginRight = `${CONFIG.sidebarWidth}px`;
    } else {
      chatPage.style.marginRight = '0';
    }
  }

  // ==========================================
  // Render Navigation List
  // ==========================================

  function renderNavList() {
    if (!navList) return;

    navList.innerHTML = '';

    if (userMessages.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'kimi-nav-empty';
      empty.textContent = '暂无消息';
      navList.appendChild(empty);
      return;
    }

    userMessages.forEach((msg) => {
      const item = createNavItem(msg);
      navList.appendChild(item);
    });

    updateActiveItem();
  }

  function createNavItem(msg) {
    const item = document.createElement('div');
    item.className = 'kimi-nav-item';
    item.dataset.msgIndex = msg.index;
    item.dataset.msgId = msg.id;

    const indicator = document.createElement('div');
    indicator.className = 'kimi-nav-indicator';

    const text = document.createElement('span');
    text.className = 'kimi-nav-text';
    text.textContent = msg.text || '[空消息]';

    const meta = document.createElement('span');
    meta.className = 'kimi-nav-meta';
    meta.textContent = `#${msg.index + 1}`;

    item.appendChild(indicator);
    item.appendChild(text);
    item.appendChild(meta);

    item.addEventListener('click', () => scrollToMessage(msg));

    return item;
  }

  // ==========================================
  // Scroll & Highlight
  // ==========================================

  function scrollToMessage(msg) {
    const target = findMessageElement(msg);
    if (!target) return;

    // Use native scrollIntoView — browser handles scrollable ancestor correctly
    target.scrollIntoView({ behavior: 'instant', block: 'start' });

    // Flash effect with gray border matching Kimi input style
    target.style.transition = 'box-shadow 0.3s ease';
    target.style.boxShadow = '0 0 0 2px rgba(0, 0, 0, 0.25)';
    setTimeout(() => {
      target.style.boxShadow = '';
    }, 1500);

    // Update active state in sidebar
    document.querySelectorAll('.kimi-nav-item').forEach((el) => el.classList.remove('active'));
    const navItem = navList.querySelector(`[data-msg-index="${msg.index}"]`);
    if (navItem) navItem.classList.add('active');
  }

  function updateActiveItem() {
    const items = navList.querySelectorAll('.kimi-nav-item');
    items.forEach((item) => {
      item.classList.toggle('active', parseInt(item.dataset.msgIndex) === currentActiveIndex);
    });

    const activeItem = navList.querySelector('.kimi-nav-item.active');
    if (activeItem) {
      activeItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function findVisibleMessage() {
    const scrollContainer = document.querySelector(SELECTORS.mainScroll);
    if (!scrollContainer || userMessages.length === 0) return -1;

    const containerRect = scrollContainer.getBoundingClientRect();
    const containerTop = containerRect.top;
    const containerCenter = containerTop + containerRect.height / 3;

    let bestIndex = 0;
    let bestDistance = Infinity;

    userMessages.forEach((msg) => {
      const el = findMessageElement(msg);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const msgCenter = rect.top + rect.height / 2;
      const distance = Math.abs(msgCenter - containerCenter);

      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = msg.index;
      }
    });

    return bestIndex;
  }

  function onScroll() {
    const newIndex = findVisibleMessage();
    if (newIndex !== currentActiveIndex) {
      currentActiveIndex = newIndex;
      updateActiveItem();
    }
  }

  const throttledScroll = throttle(onScroll, CONFIG.observerThrottleMs);

  // ==========================================
  // Observers
  // ==========================================

  function setupScrollObserver() {
    const scrollContainer = document.querySelector(SELECTORS.mainScroll);
    if (!scrollContainer) return;

    scrollContainer.removeEventListener('scroll', throttledScroll);
    scrollContainer.addEventListener('scroll', throttledScroll);
  }

  // NOTE: MutationObserver is intentionally NOT set up for automatic refresh.
  // Kimi's virtual scrolling causes constant DOM mutations which would
  // repeatedly re-render the nav list and break click handlers.
  // We extract messages once at init. Users can reload the page if new
  // messages are added and they want them in the nav.

  // ==========================================
  // Main Entry
  // ==========================================

  function refreshMessages() {
    extractUserMessages();
    renderNavList();
    onScroll();
  }

  function init() {
    if (!document.querySelector(SELECTORS.messageList)) {
      return;
    }

    createSidebar();
    createToggleButton();
    setupScrollObserver();
    refreshMessages();

    if (isSidebarVisible) {
      showSidebar();
    } else {
      hideSidebar();
    }
  }

  function destroy() {
    if (sidebar) {
      sidebar.remove();
      sidebar = null;
    }
    if (toggleBtn) {
      toggleBtn.remove();
      toggleBtn = null;
    }
    userMessages = [];
    currentActiveIndex = -1;

    const chatPage = document.querySelector(SELECTORS.chatPage);
    if (chatPage) {
      chatPage.style.marginRight = '';
    }
  }

  // ==========================================
  // SPA Navigation Detection
  // ==========================================

  let currentUrl = location.href;

  function checkUrlChange() {
    if (location.href !== currentUrl) {
      currentUrl = location.href;
      destroy();
      setTimeout(() => {
        init();
      }, 1000);
    }
  }

  const urlObserver = new MutationObserver(() => {
    checkUrlChange();
  });
  urlObserver.observe(document, { subtree: true, childList: true });

  window.addEventListener('popstate', () => {
    checkUrlChange();
  });

  // Initial init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(init, 500);
    });
  } else {
    setTimeout(init, 500);
  }

  // Re-init periodically
  setInterval(() => {
    if (!sidebar && document.querySelector(SELECTORS.messageList)) {
      init();
    }
  }, 2000);
})();
