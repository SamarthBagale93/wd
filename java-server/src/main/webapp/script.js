// Wait for the page to load before running our script
document.addEventListener('DOMContentLoaded', () => {
    const linkForm = document.getElementById('linkForm');
    const linksList = document.getElementById('linksList');
    const titleInput = document.getElementById('title');
    const urlInput = document.getElementById('url');
    const syncBtn = document.getElementById('syncBtn');

    // Base URL for our API
    const API_URL = '/links';

    // 1. Function to fetch and display all links
    async function fetchLinks() {
        try {
            const response = await fetch(API_URL);
            const links = await response.json();

            // Clear the list
            linksList.innerHTML = '';

            if (links.length === 0) {
                linksList.innerHTML = '<p class="empty-text">No bookmarks saved yet. Add one above or sync from Chrome!</p>';
                return;
            }

            // Loop through each link and create a card for it
            links.forEach(link => {
                const card = document.createElement('div');
                card.className = 'link-card';
                card.innerHTML = `
                    <div class="link-info">
                        <h3>${link.title}</h3>
                        <a href="${link.url}" target="_blank">${link.url}</a>
                    </div>
                    <button class="delete-btn" data-id="${link._id}">Delete</button>
                `;
                linksList.appendChild(card);
            });

            // Add click events to all delete buttons
            attachDeleteEvents();
        } catch (error) {
            console.error('Error fetching links:', error);
            linksList.innerHTML = '<p class="empty-text">Error loading links. Is the server running?</p>';
        }
    }

    // 2. Function to add a new link
    linkForm.addEventListener('submit', async (e) => {
        e.preventDefault(); // Prevent page from refreshing

        const title = titleInput.value.trim();
        const url = urlInput.value.trim();

        // Basic Validation
        if (!title || !url) {
            alert('Please fill in both fields.');
            return;
        }

        // Simple URL validation check
        try {
            new URL(url);
        } catch (err) {
            alert('Please enter a valid URL (including http:// or https://)');
            return;
        }

        const newLink = { title, url };

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(newLink)
            });

            if (response.ok) {
                // Clear the form
                titleInput.value = '';
                urlInput.value = '';
                // Refresh the list
                fetchLinks();
            } else {
                const data = await response.json();
                alert(data.message || 'Failed to save link.');
            }
        } catch (error) {
            console.error('Error saving link:', error);
            alert('An error occurred while saving.');
        }
    });

    // 3. Function to delete a link
    function attachDeleteEvents() {
        const deleteButtons = document.querySelectorAll('.delete-btn');
        deleteButtons.forEach(button => {
            button.addEventListener('click', async () => {
                const id = button.getAttribute('data-id');
                
                if (confirm('Are you sure you want to delete this link?')) {
                    try {
                        const response = await fetch(`${API_URL}/${id}`, {
                            method: 'DELETE'
                        });

                        if (response.ok) {
                            fetchLinks(); // Refresh the list
                        } else {
                            alert('Failed to delete link.');
                        }
                    } catch (error) {
                        console.error('Error deleting link:', error);
                        alert('An error occurred while deleting.');
                    }
                }
            });
        });
    }

    // 4. Refresh button event
    syncBtn.addEventListener('click', () => {
        fetchLinks();
    });

    // Initial fetch to load links when the page opens
    fetchLinks();
});
