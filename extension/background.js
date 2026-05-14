// Link Saver - Extension Background Script
console.log('--- LINK SAVER EXTENSION LOADED ---');

const API_URL = 'http://localhost:5000/links';
const pending = new Map();

// Helper to save to backend
async function saveToLinkSaver(bookmark) {
    console.log('Attempting to save:', bookmark.url);
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: bookmark.title || 'New Bookmark',
                url: bookmark.url,
                source: 'bookmark'
            })
        });
        if (response.ok) {
            console.log('Saved to Link Saver database!');
        } else {
            console.log('Server rejected save. (Maybe duplicate?)');
        }
    } catch (err) {
        console.error('Network error - Is the server running at localhost:5000?', err);
    }
}

// 1. Listen for clicks on the extension icon (to test if it's alive)
chrome.action.onClicked.addListener((tab) => {
    console.log('Extension icon clicked!');
    chrome.notifications.create('test-notif', {
        type: 'basic',
        iconUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        title: 'Link Saver',
        message: 'Extension is active and watching your bookmarks!'
    });
});

// 2. Listen for NEW bookmarks
chrome.bookmarks.onCreated.addListener((id, bookmark) => {
    console.log('NEW BOOKMARK DETECTED:', bookmark.url);
    
    if (!bookmark.url) return; // Ignore folders

    const notifId = 'save-' + id;
    pending.set(notifId, bookmark);

    chrome.notifications.create(notifId, {
        type: 'basic',
        iconUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        title: 'Save to Link Saver?',
        message: bookmark.title || bookmark.url,
        buttons: [{ title: '✅ Yes, Save' }, { title: '❌ No' }],
        requireInteraction: true,
        priority: 2
    });
});

// 3. Handle notification buttons
chrome.notifications.onButtonClicked.addListener((notifId, btnIndex) => {
    console.log('Button clicked:', btnIndex);
    const bookmark = pending.get(notifId);
    
    if (btnIndex === 0 && bookmark) {
        saveToLinkSaver(bookmark);
    }
    
    chrome.notifications.clear(notifId);
    pending.delete(notifId);
});

// Cleanup
chrome.notifications.onClosed.addListener((id) => pending.delete(id));

// 4. Initial Sync (Only on first install)
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.log('First time install - syncing existing bookmarks...');
        chrome.bookmarks.getTree((nodes) => {
            const walk = (list) => {
                list.forEach(n => {
                    if (n.url) saveToLinkSaver(n);
                    if (n.children) walk(n.children);
                });
            };
            walk(nodes);
        });
    }
});
