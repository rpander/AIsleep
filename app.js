// Sleep Tracker Application
class SleepTracker {
    constructor() {
        this.sleepData = this.loadData();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateDisplay();
    }

    setupEventListeners() {
        // Form submission
        document.getElementById('sleepForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.logSleep();
        });

        // Rating slider
        document.getElementById('rating').addEventListener('input', (e) => {
            document.getElementById('ratingValue').textContent = e.target.value;
        });

        // Clear data button
        document.getElementById('clearData').addEventListener('click', () => {
            if (confirm('Are you sure you want to clear all sleep data? This cannot be undone.')) {
                this.clearAllData();
            }
        });
    }

    logSleep() {
        const sleepTime = document.getElementById('sleepTime').value;
        const wakeTime = document.getElementById('wakeTime').value;
        const rating = parseInt(document.getElementById('rating').value);
        const comments = document.getElementById('comments').value.trim();

        if (!sleepTime || !wakeTime) {
            alert('Please fill in all fields');
            return;
        }

        const sleepDate = new Date(sleepTime);
        const wakeDate = new Date(wakeTime);

        if (wakeDate <= sleepDate) {
            alert('Wake time must be after sleep time');
            return;
        }

        const duration = (wakeDate - sleepDate) / (1000 * 60 * 60); // hours

        const entry = {
            id: Date.now(),
            sleepTime: sleepTime,
            wakeTime: wakeTime,
            rating: rating,
            duration: duration,
            sleepHour: sleepDate.getHours(),
            wakeHour: wakeDate.getHours(),
            comments: comments
        };

        this.sleepData.push(entry);
        this.saveData();
        this.updateDisplay();

        // Reset form
        document.getElementById('sleepForm').reset();
        document.getElementById('ratingValue').textContent = '5';

        // Success message
        this.showNotification('Sleep logged successfully!');
    }

    updateDisplay() {
        this.displayHistory();
        this.displayStats();
        this.displayRecommendations();
    }

    displayHistory() {
        const historyContainer = document.getElementById('sleepHistory');

        if (this.sleepData.length === 0) {
            historyContainer.innerHTML = '<div class="empty-state">No sleep data yet. Start logging your sleep!</div>';
            return;
        }

        // Sort by most recent first
        const sortedData = [...this.sleepData].sort((a, b) => b.id - a.id);

        historyContainer.innerHTML = sortedData.map(entry => {
            const sleepDate = new Date(entry.sleepTime);
            const wakeDate = new Date(entry.wakeTime);
            const commentsHTML = entry.comments ? `<p class="entry-comments"><strong>Notes:</strong> ${entry.comments}</p>` : '';

            return `
                <div class="sleep-entry">
                    <div class="entry-details">
                        <p><strong>Sleep:</strong> ${this.formatDateTime(sleepDate)}</p>
                        <p><strong>Wake:</strong> ${this.formatDateTime(wakeDate)}</p>
                        <p><strong>Duration:</strong> ${this.formatDuration(entry.duration)}</p>
                        ${commentsHTML}
                    </div>
                    <div class="entry-rating">${entry.rating}/10</div>
                    <button class="delete-btn" onclick="sleepTracker.deleteEntry(${entry.id})">Delete</button>
                </div>
            `;
        }).join('');
    }

    displayStats() {
        if (this.sleepData.length === 0) {
            document.getElementById('totalEntries').textContent = '0';
            document.getElementById('avgDuration').textContent = '0h 0m';
            document.getElementById('avgRating').textContent = '0';
            document.getElementById('bestSleepTime').textContent = '-';
            return;
        }

        // Total entries
        document.getElementById('totalEntries').textContent = this.sleepData.length;

        // Average duration
        const avgDuration = this.sleepData.reduce((sum, entry) => sum + entry.duration, 0) / this.sleepData.length;
        document.getElementById('avgDuration').textContent = this.formatDuration(avgDuration);

        // Average rating
        const avgRating = (this.sleepData.reduce((sum, entry) => sum + entry.rating, 0) / this.sleepData.length).toFixed(1);
        document.getElementById('avgRating').textContent = avgRating;

        // Best sleep time (time when you got highest ratings)
        const bestTime = this.findBestSleepTime();
        document.getElementById('bestSleepTime').textContent = bestTime;
    }

    findBestSleepTime() {
        if (this.sleepData.length < 3) {
            return 'Need more data';
        }

        // Group by sleep hour and calculate average rating
        const hourlyRatings = {};

        this.sleepData.forEach(entry => {
            const hour = entry.sleepHour;
            if (!hourlyRatings[hour]) {
                hourlyRatings[hour] = { total: 0, count: 0 };
            }
            hourlyRatings[hour].total += entry.rating;
            hourlyRatings[hour].count += 1;
        });

        // Find hour with highest average rating
        let bestHour = null;
        let bestRating = 0;

        for (const [hour, data] of Object.entries(hourlyRatings)) {
            const avgRating = data.total / data.count;
            if (avgRating > bestRating && data.count >= 2) {
                bestRating = avgRating;
                bestHour = parseInt(hour);
            }
        }

        if (bestHour === null) {
            return 'Need more data';
        }

        return this.formatHour(bestHour);
    }

    displayRecommendations() {
        const container = document.getElementById('recommendations');

        if (this.sleepData.length < 5) {
            container.innerHTML = '<p>Log at least 5 sleep sessions to get personalized recommendations.</p>';
            return;
        }

        const recommendations = [];

        // Analyze duration
        const avgDuration = this.sleepData.reduce((sum, entry) => sum + entry.duration, 0) / this.sleepData.length;
        if (avgDuration < 7) {
            recommendations.push('You\'re averaging less than 7 hours of sleep. Consider going to bed earlier for better rest.');
        } else if (avgDuration > 9) {
            recommendations.push('You\'re sleeping more than 9 hours on average. While some people need more sleep, consider if this is affecting your daily productivity.');
        } else {
            recommendations.push('Your average sleep duration is in the healthy range (7-9 hours).');
        }

        // Analyze ratings
        const highRatingEntries = this.sleepData.filter(entry => entry.rating >= 8);
        if (highRatingEntries.length > 0) {
            const avgHighRatingDuration = highRatingEntries.reduce((sum, entry) => sum + entry.duration, 0) / highRatingEntries.length;
            recommendations.push(`You feel best with around ${this.formatDuration(avgHighRatingDuration)} of sleep.`);
        }

        // Consistency check
        const durations = this.sleepData.map(entry => entry.duration);
        const stdDev = this.calculateStdDev(durations);
        if (stdDev > 1.5) {
            recommendations.push('Your sleep duration varies significantly. Try to maintain a more consistent sleep schedule.');
        } else {
            recommendations.push('You have a consistent sleep schedule. Keep it up!');
        }

        // Best sleep time recommendation
        const bestTime = this.findBestSleepTime();
        if (bestTime !== 'Need more data') {
            recommendations.push(`You tend to feel best when falling asleep around ${bestTime}.`);
        }

        container.innerHTML = recommendations.map(rec =>
            `<div class="recommendation-item">${rec}</div>`
        ).join('');
    }

    deleteEntry(id) {
        this.sleepData = this.sleepData.filter(entry => entry.id !== id);
        this.saveData();
        this.updateDisplay();
        this.showNotification('Entry deleted');
    }

    clearAllData() {
        this.sleepData = [];
        this.saveData();
        this.updateDisplay();
        this.showNotification('All data cleared');
    }

    // Utility functions
    saveData() {
        localStorage.setItem('sleepTrackerData', JSON.stringify(this.sleepData));
    }

    loadData() {
        const data = localStorage.getItem('sleepTrackerData');
        return data ? JSON.parse(data) : [];
    }

    formatDateTime(date) {
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    formatDuration(hours) {
        const h = Math.floor(hours);
        const m = Math.round((hours - h) * 60);
        return `${h}h ${m}m`;
    }

    formatHour(hour) {
        const period = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour % 12 || 12;
        return `${displayHour}:00 ${period}`;
    }

    calculateStdDev(values) {
        const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
        const squareDiffs = values.map(val => Math.pow(val - avg, 2));
        const avgSquareDiff = squareDiffs.reduce((sum, val) => sum + val, 0) / values.length;
        return Math.sqrt(avgSquareDiff);
    }

    showNotification(message) {
        // Simple notification (you can enhance this with a toast library)
        const notification = document.createElement('div');
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #4caf50;
            color: white;
            padding: 15px 25px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 2000);
    }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize the app
const sleepTracker = new SleepTracker();
