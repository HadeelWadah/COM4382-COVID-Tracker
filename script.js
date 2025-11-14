class CovidTracker {
    constructor() {
        this.apiUrl = 'https://coronavirus.m.pipedream.net/';
        this.data = null;
        this.countries = [];
        this.init();
    }

    async init() {
        await this.loadData();
        this.setupEventListeners();
    }

    async loadData() {
        try {
            this.showLoading();
            
            const response = await fetch(this.apiUrl);
            if (!response.ok) {
                throw new Error('Failed to fetch data from server');
            }
            
            const result = await response.json();
            this.data = result;
            
            this.processData();
            this.displayGlobalStats();
            this.displayCountries();
            
        } catch (error) {
            console.error('Error fetching data:', error);
            this.showError('❌ Failed to load data. Please try again.');
        }
    }

    processData() {
        if (!this.data || !this.data.rawData) {
            this.showError('No data available');
            return;
        }

        const countryStats = {};
        
        this.data.rawData.forEach(item => {
            const country = item.Country_Region || 'Unknown';
            
            if (!countryStats[country]) {
                countryStats[country] = {
                    confirmed: 0,
                    deaths: 0,
                    recovered: 0,
                    provinces: []
                };
            }
            
            countryStats[country].confirmed += parseInt(item.Confirmed) || 0;
            countryStats[country].deaths += parseInt(item.Deaths) || 0;
            countryStats[country].recovered += parseInt(item.Recovered) || 0;
            
            if (item.Province_State && item.Province_State !== country) {
                countryStats[country].provinces.push({
                    name: item.Province_State,
                    confirmed: parseInt(item.Confirmed) || 0,
                    deaths: parseInt(item.Deaths) || 0,
                    recovered: parseInt(item.Recovered) || 0
                });
            }
        });

        this.countries = Object.entries(countryStats)
            .map(([name, stats]) => ({
                name,
                ...stats
            }))
            .filter(country => country.confirmed > 0); 

        this.sortCountries('confirmed');
    }

    displayGlobalStats() {
        if (!this.data || !this.data.summaryStats) {
            this.calculateGlobalStatsFromCountries();
            return;
        }

        const stats = this.data.summaryStats.global;
        const globalStatsDiv = document.getElementById('globalStats');
        
        const activeCases = stats.confirmed - stats.deaths - stats.recovered;
        
        globalStatsDiv.innerHTML = `
            <div class="stat-card confirmed">
                <h3>🦠 Total Confirmed</h3>
                <div class="stat-number">${this.formatNumber(stats.confirmed)}</div>
                <p>Confirmed cases worldwide</p>
            </div>
            <div class="stat-card deaths">
                <h3>💔 Total Deaths</h3>
                <div class="stat-number">${this.formatNumber(stats.deaths)}</div>
                <p>Reported fatalities</p>
            </div>
            <div class="stat-card recovered">
                <h3>💚 Total Recovered</h3>
                <div class="stat-number">${this.formatNumber(stats.recovered)}</div>
                <p>Confirmed recoveries</p>
            </div>
            <div class="stat-card active">
                <h3>⚠️ Active Cases</h3>
                <div class="stat-number">${this.formatNumber(activeCases)}</div>
                <p>Currently active cases</p>
            </div>
        `;
    }

    calculateGlobalStatsFromCountries() {
        const globalStatsDiv = document.getElementById('globalStats');
        
        const totals = this.countries.reduce((acc, country) => ({
            confirmed: acc.confirmed + country.confirmed,
            deaths: acc.deaths + country.deaths,
            recovered: acc.recovered + country.recovered
        }), { confirmed: 0, deaths: 0, recovered: 0 });

        const activeCases = totals.confirmed - totals.deaths - totals.recovered;
        
        globalStatsDiv.innerHTML = `
            <div class="stat-card confirmed">
                <h3>🦠 Total Confirmed</h3>
                <div class="stat-number">${this.formatNumber(totals.confirmed)}</div>
                <p>Confirmed cases worldwide</p>
            </div>
            <div class="stat-card deaths">
                <h3>💔 Total Deaths</h3>
                <div class="stat-number">${this.formatNumber(totals.deaths)}</div>
                <p>Reported fatalities</p>
            </div>
            <div class="stat-card recovered">
                <h3>💚 Total Recovered</h3>
                <div class="stat-number">${this.formatNumber(totals.recovered)}</div>
                <p>Confirmed recoveries</p>
            </div>
            <div class="stat-card active">
                <h3>⚠️ Active Cases</h3>
                <div class="stat-number">${this.formatNumber(activeCases)}</div>
                <p>Currently active cases</p>
            </div>
        `;
    }

    displayCountries() {
        const countriesListDiv = document.getElementById('countriesList');
        
        if (this.countries.length === 0) {
            countriesListDiv.innerHTML = '<div class="error">No data available for display</div>';
            return;
        }

        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const filteredCountries = this.countries.filter(country => 
            country.name.toLowerCase().includes(searchTerm)
        );

        if (filteredCountries.length === 0) {
            countriesListDiv.innerHTML = '<div class="error">❌ No results found for "${searchTerm}"</div>';
            return;
        }

        const countriesToShow = searchTerm ? 
            filteredCountries : 
            filteredCountries.slice(0, 50); 

        countriesListDiv.innerHTML = countriesToShow.map(country => {
            const recoveredDisplay = country.recovered > 0 ? 
                this.formatNumber(country.recovered) : 
                '<span style="color: #999; font-style: italic;">No Data</span>';
            
            return `
            <div class="country-item">
                <div class="country-name">
                    ${country.name}
                    ${country.provinces && country.provinces.length > 0 ? 
                      `<small>(${country.provinces.length} regions)</small>` : ''}
                </div>
                <div class="country-stats">
                    <div class="country-stat">
                        <div>🦠 Confirmed</div>
                        <span class="confirmed-stat">${this.formatNumber(country.confirmed)}</span>
                    </div>
                    <div class="country-stat">
                        <div>💔 Deaths</div>
                        <span class="deaths-stat">${this.formatNumber(country.deaths)}</span>
                    </div>
                    <div class="country-stat">
                        <div>💚 Recovered</div>
                        <span class="recovered-stat">${recoveredDisplay}</span>
                    </div>
                </div>
            </div>
            `;
        }).join('');

        if (filteredCountries.length > 50 && !searchTerm) {
            countriesListDiv.innerHTML += `
                <div class="info-message">
                    📊 Showing 50 of ${filteredCountries.length} countries. Use search to find specific countries.
                </div>
            `;
        }

        if (searchTerm) {
            countriesListDiv.innerHTML = `
                <div class="info-message">
                    🔍 Found ${filteredCountries.length} countries matching "${searchTerm}"
                </div>
            ` + countriesListDiv.innerHTML;
        }
    }

    sortCountries(criteria) {
        this.countries.sort((a, b) => b[criteria] - a[criteria]);
        this.displayCountries();
    }

    filterCountries(searchTerm) {
        this.displayCountries();
    }

    formatNumber(num) {
        return new Intl.NumberFormat('en-US').format(num);
    }

    showLoading() {
        document.getElementById('globalStats').innerHTML = '<div class="loading">Loading global data...</div>';
        document.getElementById('countriesList').innerHTML = '<div class="loading">Loading countries data...</div>';
    }

    showError(message) {
        document.getElementById('globalStats').innerHTML = `<div class="error">${message}</div>`;
        document.getElementById('countriesList').innerHTML = '';
    }

    setupEventListeners() {
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.filterCountries(e.target.value.toLowerCase());
        });

        document.getElementById('sortSelect').addEventListener('change', (e) => {
            this.sortCountries(e.target.value);
        });

        document.getElementById('searchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.filterCountries(e.target.value.toLowerCase());
            }
        });
    }
}

const tracker = new CovidTracker();

async function refreshData() {
    await tracker.loadData();
}

setInterval(() => {
    refreshData();
}, 300000); 