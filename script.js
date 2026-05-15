// Initialize Icons
lucide.createIcons();

// DOM Elements
const form = document.getElementById('analysis-form');
const stockInput = document.getElementById('stock-code');
const durationSelect = document.getElementById('duration');
const loadingState = document.getElementById('loading-state');
const dashboard = document.getElementById('dashboard');
const analyzeBtn = document.getElementById('analyze-btn');

// Chart Instance
let candlestickChart = null;

// Fetch Real Sentiment Data
async function fetchRealSentiment(stockCode) {
    let sentiment = [];
    
    try {
        const newsRes = await fetch('https://api.rss2json.com/v1/api.json?rss_url=https://finance.yahoo.com/news/rssindex');
        const newsData = await newsRes.json();
        if (newsData.status === 'ok' && newsData.items.length > 0) {
            sentiment.push({
                source: 'Latest Financial News',
                icon: 'globe',
                text: newsData.items[0].title,
                type: 'neutral'
            });
        }
    } catch (e) {
        console.error("News fetch failed", e);
    }
    
    try {
        const trumpRes = await fetch('https://api.rss2json.com/v1/api.json?rss_url=https://trumpstruth.org/feed');
        const textData = await trumpRes.text();
        try {
            const trumpData = JSON.parse(textData);
            if (trumpData.status === 'ok' && trumpData.items && trumpData.items.length > 0) {
                let validText = "";
                for (let item of trumpData.items) {
                    let raw = item.description || item.content || item.title || "";
                    let stripped = raw.replace(/<[^>]*>?/gm, '').trim();
                    if (stripped.length > 5 && !stripped.startsWith("[No Title]")) {
                        validText = stripped;
                        break;
                    }
                }
                if (!validText) validText = "New statement released on Truth Social.";
                if (validText.length > 150) validText = validText.substring(0, 150) + '...';
                
                sentiment.push({ source: '@realDonaldTrump', icon: 'megaphone', text: validText, type: 'neutral' });
            }
        } catch(err) {
            if(textData && textData.length > 20 && !textData.includes('<html')) {
                let clean = textData.replace(/<[^>]*>?/gm, '').substring(0, 150) + '...';
                sentiment.push({ source: '@realDonaldTrump', icon: 'megaphone', text: clean, type: 'neutral' });
            }
        }
    } catch (e) {
        console.error("Trump fetch failed", e);
    }

    if (sentiment.length === 0) {
        sentiment.push({ source: 'Global Financial', icon: 'globe', text: `Markets react to new economic data.`, type: 'neutral' });
    }
    
    sentiment.push({ source: 'Company News', icon: 'building', text: `${stockCode} volume spikes amid broader market volatility.`, type: Math.random() > 0.5 ? 'bullish' : 'bearish' });
    
    return sentiment;
}

// Mock Data Generator
async function generateMockData(stockCode, duration) {
    // Generate some random baseline price based on string length to look somewhat consistent
    const basePrice = 100 + (stockCode.length * 15) + (Math.random() * 50);
    const isBullish = Math.random() > 0.4; // 60% chance bullish
    
    // Generate Candlesticks
    const seriesData = [];
    let currentPrice = basePrice;
    const now = new Date().getTime();
    const timeframeMs = {
        '5m': 5 * 60 * 1000,
        '10m': 10 * 60 * 1000,
        '15m': 15 * 60 * 1000,
        '1h': 60 * 60 * 1000,
        '2h': 120 * 60 * 1000,
        '1d': 24 * 60 * 60 * 1000
    }[duration];

    // Generate 30 candles
    for (let i = 30; i >= 0; i--) {
        const time = now - (i * timeframeMs);
        const open = currentPrice + (Math.random() * 4 - 2);
        const close = open + (isBullish ? (Math.random() * 5 - 1) : (Math.random() * 5 - 4));
        const high = Math.max(open, close) + Math.random() * 3;
        const low = Math.min(open, close) - Math.random() * 3;
        
        seriesData.push({
            x: time,
            y: [
                parseFloat(open.toFixed(2)),
                parseFloat(high.toFixed(2)),
                parseFloat(low.toFixed(2)),
                parseFloat(close.toFixed(2))
            ]
        });
        currentPrice = close;
    }

    const currentClose = seriesData[seriesData.length - 1].y[3];
    const rsi = (Math.random() * 60 + 20).toFixed(2); // 20 to 80
    
    return {
        price: currentClose,
        isBullish,
        chartData: seriesData,
        technicals: [
            { name: 'RSI (14)', value: rsi, signal: rsi > 70 ? 'bearish' : rsi < 30 ? 'bullish' : 'neutral', text: rsi > 70 ? 'Overbought' : rsi < 30 ? 'Oversold' : 'Neutral' },
            { name: 'MACD (12, 26)', value: (Math.random() * 2 - 1).toFixed(2), signal: isBullish ? 'bullish' : 'bearish', text: isBullish ? 'Bullish Crossover' : 'Bearish Crossover' },
            { name: 'MA (20)', value: (currentClose * 0.98).toFixed(2), signal: isBullish ? 'bullish' : 'bearish', text: isBullish ? 'Price > MA20' : 'Price < MA20' },
            { name: 'MA (50)', value: (currentClose * 0.95).toFixed(2), signal: 'bullish', text: 'Uptrend' },
            { name: 'MA (200)', value: (currentClose * 0.85).toFixed(2), signal: 'bullish', text: 'Long-term Uptrend' },
            { name: 'Volume', value: (Math.random() * 5 + 1).toFixed(1) + 'M', signal: 'neutral', text: 'Average' }
        ],
        sentiment: await fetchRealSentiment(stockCode),
        prediction: {
            direction: isBullish ? 'Bullish' : 'Bearish',
            confidence: Math.random() > 0.5 ? 'High' : 'Medium',
            reasons: [
                `Price action confirms short-term ${isBullish ? 'uptrend' : 'downtrend'}.`,
                `${isBullish ? 'Positive' : 'Negative'} momentum shown in MACD.`,
                `Company news aligns with technical structure.`
            ],
            scenarios: {
                best: `Breakout above resistance at ${(currentClose * 1.05).toFixed(2)} leading to rally.`,
                likely: `Consolidation between ${(currentClose * 0.98).toFixed(2)} and ${(currentClose * 1.02).toFixed(2)}.`,
                worst: `Breakdown below support at ${(currentClose * 0.95).toFixed(2)}.`
            }
        }
    };
}

// Render Functions
function renderChart(data) {
    const options = {
        series: [{ data: data }],
        chart: {
            type: 'candlestick',
            height: 280,
            background: 'transparent',
            toolbar: { show: false },
            animations: { enabled: true }
        },
        theme: { mode: 'dark' },
        plotOptions: {
            candlestick: {
                colors: {
                    upward: '#10b981',
                    downward: '#ef4444'
                }
            }
        },
        xaxis: {
            type: 'datetime',
            labels: { style: { colors: '#94a3b8' } },
            axisBorder: { show: false },
            axisTicks: { show: false }
        },
        yaxis: {
            tooltip: { enabled: true },
            labels: { style: { colors: '#94a3b8' } }
        },
        grid: {
            borderColor: 'rgba(255,255,255,0.08)',
            strokeDashArray: 4
        }
    };

    if (candlestickChart) {
        candlestickChart.destroy();
    }

    candlestickChart = new ApexCharts(document.querySelector("#candlestick-chart"), options);
    candlestickChart.render();
}

function renderTechnicals(technicals) {
    const container = document.getElementById('indicators-container');
    container.innerHTML = technicals.map(tech => `
        <div class="indicator-card">
            <span class="indicator-name">${tech.name}</span>
            <span class="indicator-val">${tech.value}</span>
            <span class="indicator-signal signal-${tech.signal}">${tech.text}</span>
        </div>
    `).join('');
}

function renderSentiment(sentiment) {
    const list = document.getElementById('sentiment-list');
    
    const getIconColor = (type) => {
        if(type === 'bullish') return 'color: #10b981; background: rgba(16,185,129,0.1)';
        if(type === 'bearish') return 'color: #ef4444; background: rgba(239,68,68,0.1)';
        return 'color: #3b82f6; background: rgba(59,130,246,0.1)';
    };

    list.innerHTML = sentiment.map(item => `
        <li class="sentiment-item">
            <div class="sentiment-icon" style="${getIconColor(item.type)}">
                <i data-lucide="${item.icon}"></i>
            </div>
            <div class="sentiment-content">
                <h4>${item.source}</h4>
                <p>${item.text}</p>
            </div>
        </li>
    `).join('');
    
    // Re-initialize new icons
    lucide.createIcons();
}

function renderPrediction(prediction) {
    const dirEl = document.getElementById('pred-direction');
    dirEl.textContent = prediction.direction;
    dirEl.className = 'value ' + (prediction.direction === 'Bullish' ? 'price-up' : 'price-down');

    const confEl = document.getElementById('pred-confidence');
    confEl.textContent = prediction.confidence;
    confEl.style.color = prediction.confidence === 'High' ? '#10b981' : '#f59e0b';

    document.getElementById('pred-reasons').innerHTML = prediction.reasons
        .map(r => `<li>${r}</li>`).join('');

    document.getElementById('scenario-best').textContent = prediction.scenarios.best;
    document.getElementById('scenario-likely').textContent = prediction.scenarios.likely;
    document.getElementById('scenario-worst').textContent = prediction.scenarios.worst;
}

// Main Flow
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const code = stockInput.value.toUpperCase();
    const duration = durationSelect.value;
    
    // UI State transition
    dashboard.classList.add('hidden');
    loadingState.classList.remove('hidden');
    analyzeBtn.disabled = true;
    analyzeBtn.style.opacity = '0.7';

    try {
        const data = await generateMockData(code, duration);
        
        // Update Price Badge
        const priceBadge = document.getElementById('current-price');
        priceBadge.textContent = `$${data.price.toFixed(2)}`;
        priceBadge.className = 'price-badge ' + (data.isBullish ? 'price-up' : 'price-down');

        // Render Components
        renderChart(data.chartData);
        renderTechnicals(data.technicals);
        renderSentiment(data.sentiment);
        renderPrediction(data.prediction);

        // UI State transition back
        loadingState.classList.add('hidden');
        dashboard.classList.remove('hidden');
        analyzeBtn.disabled = false;
        analyzeBtn.style.opacity = '1';
        
    } catch (err) {
        console.error(err);
        alert("An error occurred during analysis.");
        loadingState.classList.add('hidden');
        analyzeBtn.disabled = false;
        analyzeBtn.style.opacity = '1';
    }
});
