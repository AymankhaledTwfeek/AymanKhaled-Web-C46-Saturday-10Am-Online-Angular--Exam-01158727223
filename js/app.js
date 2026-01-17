/**
 * NutriPlan - Nutrition Tracking Application
 * Built with OOP Architecture
 */

// ===== Configuration =====
const CONFIG = {
    API_BASE_URL: 'https://nutriplan-api.vercel.app/api',
    API_KEY: 'Q7pcp4wfwCXUlFz0GDA8vtgpbTiIU1A2vljjbjx1',
    DAILY_GOALS: {
        calories: 2000,
        protein: 150,
        carbs: 250,
        fats: 65
    },
    ITEMS_PER_PAGE: 25
};

// Category colors and icons mapping
const CATEGORY_CONFIG = {
    'Beef': { color: '#ef4444', icon: 'fa-drumstick-bite' },
    'Chicken': { color: '#f97316', icon: 'fa-drumstick-bite' },
    'Dessert': { color: '#ec4899', icon: 'fa-cake-candles' },
    'Lamb': { color: '#10b981', icon: 'fa-drumstick-bite' },
    'Miscellaneous': { color: '#6b7280', icon: 'fa-bowl-food' },
    'Pasta': { color: '#3b82f6', icon: 'fa-bowl-food' },
    'Pork': { color: '#f59e0b', icon: 'fa-bacon' },
    'Seafood': { color: '#06b6d4', icon: 'fa-fish' },
    'Side': { color: '#84cc16', icon: 'fa-carrot' },
    'Starter': { color: '#14b8a6', icon: 'fa-utensils' },
    'Vegan': { color: '#22c55e', icon: 'fa-leaf' },
    'Vegetarian': { color: '#10b981', icon: 'fa-seedling' },
    'Breakfast': { color: '#fbbf24', icon: 'fa-egg' },
    'Goat': { color: '#a855f7', icon: 'fa-drumstick-bite' }
};

// ===== Router Class =====
class Router {
    constructor() {
        this.routes = {};
        this.currentRoute = null;
        this.init();
    }

    init() {
        window.addEventListener('hashchange', () => this.handleRouteChange());
        window.addEventListener('load', () => this.handleRouteChange());
    }

    addRoute(path, handler) {
        this.routes[path] = handler;
    }

    navigate(path) {
        window.location.hash = path;
    }

    handleRouteChange() {
        const hash = window.location.hash || '#/';
        const path = hash.replace('#', '') || '/';
        
        let matchedRoute = null;
        let params = {};

        for (const route in this.routes) {
            const routeParts = route.split('/');
            const pathParts = path.split('/');

            if (routeParts.length === pathParts.length) {
                let match = true;
                const tempParams = {};

                for (let i = 0; i < routeParts.length; i++) {
                    if (routeParts[i].startsWith(':')) {
                        tempParams[routeParts[i].slice(1)] = pathParts[i];
                    } else if (routeParts[i] !== pathParts[i]) {
                        match = false;
                        break;
                    }
                }

                if (match) {
                    matchedRoute = route;
                    params = tempParams;
                    break;
                }
            }
        }

        if (matchedRoute && this.routes[matchedRoute]) {
            this.currentRoute = matchedRoute;
            this.routes[matchedRoute](params);
        } else {
            this.navigate('/');
        }

        this.updateNavigation(path);
    }

    updateNavigation(path) {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
            const href = item.getAttribute('href').replace('#', '');
            if (path === href || (path.startsWith('/meal/') && href === '/')) {
                item.classList.add('active');
            }
        });
    }
}

// ===== API Service Class =====
class APIService {
    constructor() {
        this.baseUrl = CONFIG.API_BASE_URL;
        this.cache = new Map();
    }

    async fetchWithCache(url, cacheKey, skipCache = false) {
        if (!skipCache && this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error('Network response was not ok');
            const data = await response.json();
            if (!skipCache) {
                this.cache.set(cacheKey, data);
            }
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // ===== Meals Endpoints =====
    async getCategories() {
        const data = await this.fetchWithCache(
            `${this.baseUrl}/meals/categories`,
            'categories'
        );
        // API returns { results: [...] } or direct array
        return data?.results || data || [];
    }

    async getAreas() {
        const data = await this.fetchWithCache(
            `${this.baseUrl}/meals/areas`,
            'areas'
        );
        // API returns { results: [{ name: "..." }] }
        return data?.results || [];
    }

    async searchMeals(query) {
        const data = await this.fetchWithCache(
            `${this.baseUrl}/meals/search?q=${encodeURIComponent(query)}`,
            `search_${query}`
        );
        // API returns { results: [...], pagination: {...} }
        return data?.results || data || [];
    }

    async filterMeals(category = '', area = '', limit = 25) {
        let url = `${this.baseUrl}/meals/filter?limit=${limit}`;
        if (category) url += `&category=${encodeURIComponent(category)}`;
        if (area) url += `&area=${encodeURIComponent(area)}`;
        
        const data = await this.fetchWithCache(
            url,
            `filter_${category}_${area}_${limit}`
        );
        // API returns { results: [...], pagination: {...} }
        return data?.results || data || [];
    }

    async getMealsByCategory(category, limit = 25) {
        return this.filterMeals(category, '', limit);
    }

    async getMealsByArea(area, limit = 25) {
        return this.filterMeals('', area, limit);
    }

    async getMealById(id) {
        const data = await this.fetchWithCache(
            `${this.baseUrl}/meals/${id}`,
            `meal_${id}`
        );
        // API returns { result: {...} }
        return data?.result || null;
    }

    async getRandomMeals(count = 25) {
        // Use /meals/random endpoint
        const data = await this.fetchWithCache(
            `${this.baseUrl}/meals/random?count=${count}`,
            'random_meals',
            true // Skip cache to get fresh random results
        );
        // API returns { message, pagination, results: [...] }
        return data?.results || [];
    }

    // ===== Products Endpoints =====
    async getProductCategories(page = 1, limit = 50) {
        try {
            const url = `${this.baseUrl}/products/categories?page=${page}&limit=${limit}`;
            const response = await fetch(url);
            if (!response.ok) throw new Error('Failed to fetch product categories');
            const data = await response.json();
            // API returns { results: [{ id, name, products, url }] }
            return data?.results || [];
        } catch (error) {
            console.error('Product Categories API Error:', error);
            return [];
        }
    }

    async getProductsByCategory(categoryId, page = 1, limit = 24) {
        try {
            const url = `${this.baseUrl}/products/category/${categoryId}?page=${page}&limit=${limit}`;
            const response = await fetch(url);
            if (!response.ok) throw new Error('Failed to fetch products');
            const data = await response.json();
            // API returns { results: [{ barcode, name, nutritionGrade, nutrients }] }
            return data?.results || [];
        } catch (error) {
            console.error('Products by Category API Error:', error);
            return [];
        }
    }

    async searchProducts(query) {
        try {
            const url = `${this.baseUrl}/products/search?q=${encodeURIComponent(query)}`;
            const response = await fetch(url);
            if (!response.ok) throw new Error('Product search failed');
            const data = await response.json();
            // API returns { count, results: [{ barcode, name, nutritionGrade, nutrients }] }
            return data?.results || [];
        } catch (error) {
            console.error('Product API Error:', error);
            return [];
        }
    }

    async getProductByBarcode(barcode) {
        try {
            const url = `${this.baseUrl}/products/barcode/${barcode}`;
            const response = await fetch(url);
            if (!response.ok) throw new Error('Product not found');
            const data = await response.json();
            // API returns { result: { barcode, name, nutritionGrade, nutrients } }
            return data?.result || null;
        } catch (error) {
            console.error('Barcode API Error:', error);
            return null;
        }
    }

    // ===== Nutrition Endpoints (Requires API Key) =====
    async searchNutrition(query, page = 1) {
        if (!CONFIG.API_KEY) {
            console.warn('API Key required for nutrition endpoints');
            return [];
        }
        try {
            const url = `${this.baseUrl}/nutrition/search?q=${encodeURIComponent(query)}&page=${page}`;
            const response = await fetch(url, {
                headers: {
                    'accept': 'application/json',
                    'x-api-key': CONFIG.API_KEY
                }
            });
            if (!response.ok) throw new Error('Nutrition search failed');
            const data = await response.json();
            // API returns { results: [{ id, description, brand, nutrients: { calories, protein, fat, carbs } }] }
            return data?.results || [];
        } catch (error) {
            console.error('Nutrition API Error:', error);
            return [];
        }
    }

    async getNutritionById(id) {
        if (!CONFIG.API_KEY) {
            console.warn('API Key required for nutrition endpoints');
            return null;
        }
        try {
            const url = `${this.baseUrl}/nutrition/food/${id}`;
            const response = await fetch(url, {
                headers: {
                    'accept': 'application/json',
                    'x-api-key': CONFIG.API_KEY
                }
            });
            if (!response.ok) throw new Error('Food not found');
            const data = await response.json();
            // API returns { result: { id, description, brand, nutrients } }
            return data?.result || null;
        } catch (error) {
            console.error('Nutrition API Error:', error);
            return null;
        }
    }

    async analyzeRecipe(title, ingredients) {
        if (!CONFIG.API_KEY) {
            console.warn('API Key required for nutrition endpoints');
            return null;
        }
        try {
            const url = `${this.baseUrl}/nutrition/analyze`;
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'accept': 'application/json',
                    'Content-Type': 'application/json',
                    'x-api-key': CONFIG.API_KEY
                },
                body: JSON.stringify({ title, ingredients })
            });
            if (!response.ok) throw new Error('Recipe analysis failed');
            const data = await response.json();
            // API returns { totalCalories, breakdown: [...] }
            return data || null;
        } catch (error) {
            console.error('Nutrition API Error:', error);
            return null;
        }
    }
}

// ===== Storage Manager Class =====
class StorageManager {
    constructor() {
        this.STORAGE_KEY = 'nutriplan_food_log';
        this.GOALS_KEY = 'nutriplan_goals';
    }

    getDateKey(date = new Date()) {
        return date.toISOString().split('T')[0];
    }

    getFoodLog() {
        const data = localStorage.getItem(this.STORAGE_KEY);
        return data ? JSON.parse(data) : {};
    }

    saveFoodLog(log) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(log));
    }

    getDayLog(date = new Date()) {
        const log = this.getFoodLog();
        const dateKey = this.getDateKey(date);
        return log[dateKey] || [];
    }

    addMealToLog(meal, date = new Date()) {
        const log = this.getFoodLog();
        const dateKey = this.getDateKey(date);
        
        if (!log[dateKey]) {
            log[dateKey] = [];
        }

        const logEntry = {
            id: Date.now().toString(),
            mealId: meal.id || meal.idMeal,
            name: meal.name || meal.strMeal,
            image: meal.image || meal.thumbnail || meal.strMealThumb,
            category: meal.category || meal.strCategory || 'Product',
            calories: meal.calories || this.generateRandomNutrition().calories,
            protein: meal.protein || this.generateRandomNutrition().protein,
            carbs: meal.carbs || this.generateRandomNutrition().carbs,
            fats: meal.fats || this.generateRandomNutrition().fats,
            timestamp: new Date().toISOString(),
            type: meal.type || 'meal'
        };

        log[dateKey].push(logEntry);
        this.saveFoodLog(log);
        return logEntry;
    }

    removeMealFromLog(entryId, date = new Date()) {
        const log = this.getFoodLog();
        const dateKey = this.getDateKey(date);
        
        if (log[dateKey]) {
            log[dateKey] = log[dateKey].filter(item => item.id !== entryId);
            this.saveFoodLog(log);
        }
    }

    clearDayLog(date = new Date()) {
        const log = this.getFoodLog();
        const dateKey = this.getDateKey(date);
        
        if (log[dateKey]) {
            log[dateKey] = [];
            this.saveFoodLog(log);
        }
    }

    getDayTotals(date = new Date()) {
        const dayLog = this.getDayLog(date);
        return dayLog.reduce((totals, item) => ({
            calories: totals.calories + (item.calories || 0),
            protein: totals.protein + (item.protein || 0),
            carbs: totals.carbs + (item.carbs || 0),
            fats: totals.fats + (item.fats || 0)
        }), { calories: 0, protein: 0, carbs: 0, fats: 0 });
    }

    generateRandomNutrition() {
        return {
            calories: Math.floor(Math.random() * 400) + 200,
            protein: Math.floor(Math.random() * 30) + 10,
            carbs: Math.floor(Math.random() * 50) + 20,
            fats: Math.floor(Math.random() * 20) + 5
        };
    }

    getGoals() {
        const data = localStorage.getItem(this.GOALS_KEY);
        return data ? JSON.parse(data) : CONFIG.DAILY_GOALS;
    }
}

// ===== UI Manager Class =====
class UIManager {
    constructor() {
        this.elements = {};
        this.cacheElements();
    }

    cacheElements() {
        this.elements = {
            // Pages
            homePage: document.getElementById('homePage'),
            mealDetailsPage: document.getElementById('mealDetailsPage'),
            foodlogPage: document.getElementById('foodlogPage'),
            scannerPage: document.getElementById('scannerPage'),
            
            // Home
            recipesGrid: document.getElementById('recipesGrid'),
            homeLoading: document.getElementById('homeLoading'),
            searchMeals: document.getElementById('searchMeals'),
            areasFilter: document.getElementById('areasFilter'),
            categoriesGrid: document.getElementById('categoriesGrid'),
            recipesCount: document.getElementById('recipesCount'),
            viewAllCategories: document.getElementById('viewAllCategories'),
            
            // Meal Details
            mealDetailsContainer: document.getElementById('mealDetailsContainer'),
            backToHome: document.getElementById('backToHome'),
            
            // Food Log
            foodlogEmptyState: document.getElementById('foodlogEmptyState'),
            loggedItemsSection: document.getElementById('loggedItemsSection'),
            weeklyCalendar: document.getElementById('weeklyCalendar'),
            weeklyAverage: document.getElementById('weeklyAverage'),
            totalItemsWeek: document.getElementById('totalItemsWeek'),
            daysOnGoal: document.getElementById('daysOnGoal'),
            currentDateLabel: document.getElementById('currentDateLabel'),
            prevDay: document.getElementById('prevDay'),
            nextDay: document.getElementById('nextDay'),
            loggedMealsList: document.getElementById('loggedMealsList'),
            totalCalories: document.getElementById('totalCalories'),
            totalProtein: document.getElementById('totalProtein'),
            totalCarbs: document.getElementById('totalCarbs'),
            totalFats: document.getElementById('totalFats'),
            caloriesBar: document.getElementById('caloriesBar'),
            proteinBar: document.getElementById('proteinBar'),
            carbsBar: document.getElementById('carbsBar'),
            fatsBar: document.getElementById('fatsBar'),
            
            // Scanner
            productSearch: document.getElementById('productSearch'),
            barcodeSearch: document.getElementById('barcodeSearch'),
            searchProduct: document.getElementById('searchProduct'),
            lookupBarcode: document.getElementById('lookupBarcode'),
            productsResults: document.getElementById('productsResults'),
            scannerLoading: document.getElementById('scannerLoading'),
            resultsHeader: document.getElementById('resultsHeader'),
            resultsCount: document.getElementById('resultsCount'),
            productCategories: document.getElementById('productCategories'),
            
            // Toast
            toast: document.getElementById('toast'),
            toastMessage: document.getElementById('toastMessage'),
            
            // Log Meal Modal
            logMealModal: document.getElementById('logMealModal'),
            modalMealImage: document.getElementById('modalMealImage'),
            modalMealName: document.getElementById('modalMealName'),
            modalMealCategory: document.getElementById('modalMealCategory'),
            servingsInput: document.getElementById('servingsInput'),
            decreaseServings: document.getElementById('decreaseServings'),
            increaseServings: document.getElementById('increaseServings'),
            previewCalories: document.getElementById('previewCalories'),
            previewProtein: document.getElementById('previewProtein'),
            previewCarbs: document.getElementById('previewCarbs'),
            previewFat: document.getElementById('previewFat'),
            cancelLogMeal: document.getElementById('cancelLogMeal'),
            confirmLogMeal: document.getElementById('confirmLogMeal'),
            
            // Success Modal
            successModal: document.getElementById('successModal'),
            successMessage: document.getElementById('successMessage'),
            caloriesAdded: document.getElementById('caloriesAdded')
        };
    }

    // Show Log Meal Modal
    showLogMealModal(mealData) {
        this.elements.modalMealImage.src = mealData.thumbnail || mealData.image || 'https://via.placeholder.com/56';
        this.elements.modalMealName.textContent = mealData.name;
        this.elements.modalMealCategory.textContent = mealData.category || 'Meal';
        this.elements.servingsInput.value = 1;
        
        // Store meal data for later use
        this.currentMealData = mealData;
        
        // Update nutrition preview
        this.updateNutritionPreview(1);
        
        // Show modal
        this.elements.logMealModal.classList.add('active');
    }

    // Update nutrition preview based on servings
    updateNutritionPreview(servings) {
        if (!this.currentMealData) return;
        
        const meal = this.currentMealData;
        this.elements.previewCalories.textContent = Math.round((meal.calories || 0) * servings);
        this.elements.previewProtein.textContent = Math.round((meal.protein || 0) * servings) + 'g';
        this.elements.previewCarbs.textContent = Math.round((meal.carbs || 0) * servings) + 'g';
        this.elements.previewFat.textContent = Math.round((meal.fats || meal.fat || 0) * servings) + 'g';
    }

    // Hide Log Meal Modal
    hideLogMealModal() {
        this.elements.logMealModal.classList.remove('active');
        this.currentMealData = null;
    }

    // Show Success Modal
    showSuccessModal(mealName, servings, calories) {
        this.elements.successMessage.textContent = `${mealName} (${servings} serving${servings > 1 ? 's' : ''}) has been added to your daily log.`;
        this.elements.caloriesAdded.textContent = `+${Math.round(calories)} calories`;
        this.elements.successModal.classList.add('active');
        
        // Auto hide after 2 seconds
        setTimeout(() => {
            this.hideSuccessModal();
        }, 2000);
    }

    // Hide Success Modal
    hideSuccessModal() {
        this.elements.successModal.classList.remove('active');
    }

    showPage(pageName) {
        const pages = ['homePage', 'mealDetailsPage', 'foodlogPage', 'scannerPage'];
        pages.forEach(page => {
            const element = this.elements[page];
            if (element) {
                element.classList.toggle('active', page === `${pageName}Page`);
            }
        });
    }

    showLoading(container) {
        if (container) container.classList.remove('hidden');
    }

    hideLoading(container) {
        if (container) container.classList.add('hidden');
    }

    showToast(message, type = 'success') {
        const toast = this.elements.toast;
        const toastMessage = this.elements.toastMessage;
        
        toast.className = 'toast';
        toast.classList.add(type, 'show');
        toastMessage.textContent = message;

        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // Render Areas Filter Chips
    renderAreasFilter(areas, selectedArea = '') {
        const container = this.elements.areasFilter;
        if (!container) return;

        let html = `<button class="area-chip ${!selectedArea ? 'active' : ''}" data-area="">All Cuisines</button>`;
        
        areas.forEach(area => {
            // Support both formats: { name: "..." } or { strArea: "..." } or just string
            const areaName = area.name || area.strArea || area;
            const isActive = selectedArea === areaName ? 'active' : '';
            html += `<button class="area-chip ${isActive}" data-area="${areaName}">${areaName}</button>`;
        });

        container.innerHTML = html;
    }

    // Render Categories Grid
    renderCategories(categories) {
        const container = this.elements.categoriesGrid;
        if (!container) return;

        container.innerHTML = categories.map(cat => {
            // API returns { id, name, thumbnail }
            const categoryName = cat.name || cat.strCategory || cat;
            const categoryThumbnail = cat.thumbnail || null;
            const config = CATEGORY_CONFIG[categoryName] || { color: '#6b7280', icon: 'fa-utensils' };
            
            return `
                <div class="category-card" data-category="${categoryName}">
                    ${categoryThumbnail ? 
                        `<img src="${categoryThumbnail}" alt="${categoryName}" class="category-thumb">` :
                        `<div class="category-icon" style="background: ${config.color}">
                            <i class="fas ${config.icon}"></i>
                        </div>`
                    }
                    <span>${categoryName}</span>
                </div>
            `;
        }).join('');
    }

    // Render Recipe Card
    renderRecipeCard(meal) {
        // Support both API formats (new: id, name, thumbnail | old: idMeal, strMeal, strMealThumb)
        const id = meal.id || meal.idMeal;
        const name = meal.name || meal.strMeal;
        const image = meal.thumbnail || meal.strMealThumb || meal.image;
        const category = meal.category || meal.strCategory || 'Meal';
        const area = meal.area || meal.strArea || '';
        
        // Get nutrition data
        const nutrition = meal.nutrition || {};
        const calories = nutrition.calories || meal.calories || new StorageManager().generateRandomNutrition().calories;
        const protein = nutrition.protein || meal.protein || new StorageManager().generateRandomNutrition().protein;
        const carbs = nutrition.carbs || meal.carbs || new StorageManager().generateRandomNutrition().carbs;
        const fats = nutrition.fats || meal.fats || new StorageManager().generateRandomNutrition().fats;
        
        return `
            <article class="recipe-card" data-meal-id="${id}">
                <div class="recipe-card-image">
                    <img src="${image}" alt="${name}" loading="lazy">
                    <span class="recipe-card-badge">${category}</span>
                </div>
                <div class="recipe-card-content">
                    <h3 class="recipe-card-title">${name}</h3>
                    <div class="recipe-card-meta">
                        ${area ? `<span><i class="fas fa-globe"></i> ${area}</span>` : ''}
                        <span><i class="fas fa-clock"></i> 30 min</span>
                    </div>
                    <div class="recipe-card-macros">
                        <div class="macro-item">
                            <span class="value">${calories}</span>
                            <span class="label">kcal</span>
                        </div>
                        <div class="macro-item">
                            <span class="value">${protein}g</span>
                            <span class="label">protein</span>
                        </div>
                        <div class="macro-item">
                            <span class="value">${carbs}g</span>
                            <span class="label">carbs</span>
                        </div>
                        <div class="macro-item">
                            <span class="value">${fats}g</span>
                            <span class="label">fats</span>
                        </div>
                    </div>
                </div>
            </article>
        `;
    }

    // Render Recipes Grid
    renderRecipes(meals, filterInfo = '') {
        const grid = this.elements.recipesGrid;
        const countEl = this.elements.recipesCount;
        
        if (!grid) return;

        if (!meals || meals.length === 0) {
            grid.innerHTML = `
                <div class="empty-state" style="grid-column: 1/-1;">
                    <i class="fas fa-search"></i>
                    <h3>No recipes found</h3>
                    <p>Try adjusting your filters or search terms</p>
                </div>
            `;
            if (countEl) countEl.textContent = 'No recipes found';
            return;
        }

        grid.innerHTML = meals.map(meal => this.renderRecipeCard(meal)).join('');
        
        if (countEl) {
            countEl.textContent = `Showing ${meals.length} ${filterInfo ? filterInfo + ' ' : ''}recipes`;
        }
    }

    // Render Meal Details
    renderMealDetails(meal) {
        const container = this.elements.mealDetailsContainer;
        if (!container || !meal) return;

        // Support both API formats
        const id = meal.id || meal.idMeal;
        const name = meal.name || meal.strMeal;
        const image = meal.thumbnail || meal.strMealThumb || meal.image;
        const category = meal.category || meal.strCategory || 'Meal';
        const area = meal.area || meal.strArea || 'International';
        const tags = meal.tags || meal.strTags || '';
        const youtubeUrl = meal.youtube || meal.strYoutube || '';
        const source = meal.source || meal.strSource || '';

        // Extract ingredients
        let ingredients = [];
        if (meal.ingredients && Array.isArray(meal.ingredients)) {
            ingredients = meal.ingredients;
        } else {
            for (let i = 1; i <= 20; i++) {
                const ingredient = meal[`strIngredient${i}`];
                const measure = meal[`strMeasure${i}`];
                if (ingredient && ingredient.trim()) {
                    ingredients.push({ ingredient, measure: measure || '' });
                }
            }
        }

        // Extract instructions
        let instructions = [];
        if (meal.instructions && Array.isArray(meal.instructions)) {
            instructions = meal.instructions;
        } else if (meal.strInstructions) {
            instructions = meal.strInstructions.split(/\r\n|\n/).filter(step => step.trim());
        }

        // Get nutrition - generate more detailed nutrition
        const baseNutrition = new StorageManager().generateRandomNutrition();
        const nutrition = {
            calories: meal.nutrition?.calories || meal.calories || baseNutrition.calories,
            protein: meal.nutrition?.protein || meal.protein || baseNutrition.protein,
            carbs: meal.nutrition?.carbs || meal.carbs || baseNutrition.carbs,
            fat: meal.nutrition?.fat || meal.fats || baseNutrition.fats,
            fiber: meal.nutrition?.fiber || Math.floor(Math.random() * 20) + 5,
            sugar: meal.nutrition?.sugar || Math.floor(Math.random() * 60) + 20,
            saturatedFat: meal.nutrition?.saturatedFat || Math.floor(Math.random() * 10) + 2
        };

        // Extract YouTube video ID
        let videoId = '';
        if (youtubeUrl) {
            const match = youtubeUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
            if (match) videoId = match[1];
        }

        // Build tags
        const tagColors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];
        let allTags = [category, area];
        if (tags) {
            const tagArray = typeof tags === 'string' ? tags.split(',') : tags;
            allTags = allTags.concat(tagArray.map(t => t.trim()).filter(t => t));
        }

        container.innerHTML = `
            <!-- Hero Image -->
            <div class="recipe-hero">
                <img src="${image}" alt="${name}">
                <div class="recipe-hero-overlay">
                    <div class="recipe-hero-tags">
                        ${allTags.slice(0, 3).map((tag, i) => 
                            `<span class="hero-tag" style="background: ${tagColors[i % tagColors.length]}">${tag}</span>`
                        ).join('')}
                    </div>
                    <h1 class="recipe-hero-title">${name}</h1>
                    <div class="recipe-hero-meta">
                        <span><i class="fas fa-clock"></i> 30 min</span>
                        <span><i class="fas fa-utensils"></i> 4 servings</span>
                        <span><i class="fas fa-fire"></i> ${nutrition.calories} cal/serving</span>
                    </div>
                </div>
            </div>

            <!-- Log Button -->
            <button class="btn-log-meal-full" data-meal='${JSON.stringify({
                id: id,
                name: name,
                thumbnail: image,
                category: category,
                calories: nutrition.calories,
                protein: nutrition.protein,
                carbs: nutrition.carbs,
                fats: nutrition.fat
            }).replace(/'/g, "&#39;")}'>
                <i class="fas fa-bookmark"></i> Log This Meal
            </button>

            <!-- Content Grid -->
            <div class="recipe-content-grid">
                <!-- Left: Ingredients & Instructions -->
                <div class="recipe-main-content">
                    <!-- Ingredients -->
                    <div class="recipe-card">
                        <div class="recipe-card-header">
                            <h3><i class="fas fa-list"></i> Ingredients</h3>
                            <span class="items-count">${ingredients.length} items</span>
                        </div>
                        <div class="ingredients-checklist">
                            ${ingredients.map(item => {
                                const ingredientName = item.ingredient || item.name || item;
                                const measure = item.measure || item.amount || '';
                                return `
                                    <label class="ingredient-checkbox">
                                        <input type="checkbox">
                                        <span class="checkmark"></span>
                                        <span class="ingredient-text">
                                            <strong>${measure}</strong> ${ingredientName}
                                        </span>
                                    </label>
                                `;
                            }).join('')}
                        </div>
                    </div>

                    <!-- Instructions -->
                    <div class="recipe-card">
                        <div class="recipe-card-header">
                            <h3><i class="fas fa-tasks"></i> Instructions</h3>
                        </div>
                        <div class="instructions-list">
                            ${instructions.map((step, index) => {
                                const stepText = typeof step === 'string' ? step : step.text || step.instruction || '';
                                const colors = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899'];
                                return `
                                    <div class="instruction-step">
                                        <span class="step-number" style="background: ${colors[index % colors.length]}">${index + 1}</span>
                                        <p class="step-text">${stepText}</p>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>

                    <!-- Video -->
                    ${videoId ? `
                        <div class="recipe-card">
                            <div class="recipe-card-header">
                                <h3><i class="fab fa-youtube" style="color: #ff0000;"></i> Video Tutorial</h3>
                            </div>
                            <div class="video-container">
                                <iframe 
                                    src="https://www.youtube.com/embed/${videoId}" 
                                    allowfullscreen
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture">
                                </iframe>
                            </div>
                        </div>
                    ` : ''}
                </div>

                <!-- Right: Nutrition Facts -->
                <div class="recipe-sidebar">
                    <div class="nutrition-facts-card">
                        <div class="nutrition-facts-header">
                            <i class="fas fa-leaf"></i>
                            <h3>Nutrition Facts</h3>
                        </div>
                        <p class="nutrition-serving">Per serving</p>
                        
                        <div class="calories-display">
                            <span class="calories-label">Calories per serving</span>
                            <span class="calories-value">${nutrition.calories}</span>
                            <span class="calories-total">Total: ${Math.round(nutrition.calories * 4)} cal</span>
                        </div>

                        <div class="nutrition-bars">
                            <div class="nutrition-bar-item">
                                <div class="nutrition-bar-header">
                                    <span><span class="dot protein"></span> Protein</span>
                                    <span>${nutrition.protein}g</span>
                                </div>
                                <div class="nutrition-bar">
                                    <div class="nutrition-bar-fill protein" style="width: ${Math.min(nutrition.protein / 50 * 100, 100)}%"></div>
                                </div>
                            </div>
                            <div class="nutrition-bar-item">
                                <div class="nutrition-bar-header">
                                    <span><span class="dot carbs"></span> Carbs</span>
                                    <span>${nutrition.carbs}g</span>
                                </div>
                                <div class="nutrition-bar">
                                    <div class="nutrition-bar-fill carbs" style="width: ${Math.min(nutrition.carbs / 100 * 100, 100)}%"></div>
                                </div>
                            </div>
                            <div class="nutrition-bar-item">
                                <div class="nutrition-bar-header">
                                    <span><span class="dot fat"></span> Fat</span>
                                    <span>${nutrition.fat}g</span>
                                </div>
                                <div class="nutrition-bar">
                                    <div class="nutrition-bar-fill fat" style="width: ${Math.min(nutrition.fat / 65 * 100, 100)}%"></div>
                                </div>
                            </div>
                            <div class="nutrition-bar-item">
                                <div class="nutrition-bar-header">
                                    <span><span class="dot fiber"></span> Fiber</span>
                                    <span>${nutrition.fiber}g</span>
                                </div>
                                <div class="nutrition-bar">
                                    <div class="nutrition-bar-fill fiber" style="width: ${Math.min(nutrition.fiber / 30 * 100, 100)}%"></div>
                                </div>
                            </div>
                            <div class="nutrition-bar-item">
                                <div class="nutrition-bar-header">
                                    <span><span class="dot sugar"></span> Sugar</span>
                                    <span>${nutrition.sugar}g</span>
                                </div>
                                <div class="nutrition-bar">
                                    <div class="nutrition-bar-fill sugar" style="width: ${Math.min(nutrition.sugar / 100 * 100, 100)}%"></div>
                                </div>
                            </div>
                            <div class="nutrition-bar-item">
                                <div class="nutrition-bar-header">
                                    <span><span class="dot saturated"></span> Saturated Fat</span>
                                    <span>${nutrition.saturatedFat}g</span>
                                </div>
                                <div class="nutrition-bar">
                                    <div class="nutrition-bar-fill saturated" style="width: ${Math.min(nutrition.saturatedFat / 20 * 100, 100)}%"></div>
                                </div>
                            </div>
                        </div>

                        <div class="vitamins-section">
                            <h4>Vitamins & Minerals (% Daily Value)</h4>
                            <div class="vitamins-grid">
                                <div><span>Vitamin A</span><span>${Math.floor(Math.random() * 50) + 10}%</span></div>
                                <div><span>Vitamin C</span><span>${Math.floor(Math.random() * 100) + 50}%</span></div>
                                <div><span>Calcium</span><span>${Math.floor(Math.random() * 30) + 5}%</span></div>
                                <div><span>Iron</span><span>${Math.floor(Math.random() * 50) + 20}%</span></div>
                                <div><span>Vitamin D</span><span>${Math.floor(Math.random() * 10)}%</span></div>
                                <div><span>Potassium</span><span>${Math.floor(Math.random() * 300) + 100}mg</span></div>
                            </div>
                        </div>

                        <div class="other-nutrition">
                            <h4>Other</h4>
                            <div class="other-grid">
                                <div><span>Cholesterol</span><span>${Math.floor(Math.random() * 50) + 10}mg</span></div>
                                <div><span>Sodium</span><span>${Math.floor(Math.random() * 500) + 200}mg</span></div>
                            </div>
                        </div>

                        <div class="diet-labels">
                            <h4>Diet Labels</h4>
                            <div class="diet-tags">
                                <span class="diet-tag">Low-Carb</span>
                                <span class="diet-tag">Vegetarian</span>
                                <span class="diet-tag">Vegan</span>
                                <span class="diet-tag">Gluten-Free</span>
                                <span class="diet-tag">Dairy-Free</span>
                            </div>
                        </div>

                        ${source ? `
                            <div class="recipe-source">
                                <h4>Recipe Source</h4>
                                <a href="${source}" target="_blank" class="source-link">
                                    <i class="fas fa-external-link-alt"></i> View Original Recipe
                                </a>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    // Render Weekly Calendar
    renderWeeklyCalendar(storage, selectedDate) {
        const container = this.elements.weeklyCalendar;
        if (!container) return;

        const today = new Date();
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        
        // Get start of week (Sunday)
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());

        let html = '';
        let totalCaloriesWeek = 0;
        let totalItemsWeek = 0;
        let daysOnGoal = 0;
        const goals = storage.getGoals();

        for (let i = 0; i < 7; i++) {
            const date = new Date(startOfWeek);
            date.setDate(startOfWeek.getDate() + i);
            
            const dayLog = storage.getDayLog(date);
            const dayTotals = storage.getDayTotals(date);
            const isToday = date.toDateString() === today.toDateString();
            const isSelected = date.toDateString() === selectedDate.toDateString();
            const hasData = dayLog.length > 0;

            totalCaloriesWeek += dayTotals.calories;
            totalItemsWeek += dayLog.length;
            if (dayTotals.calories > 0 && dayTotals.calories <= goals.calories) {
                daysOnGoal++;
            }

            const classes = ['calendar-day'];
            if (isToday) classes.push('today');
            if (hasData) classes.push('has-data');
            if (isSelected) classes.push('selected');

            html += `
                <div class="${classes.join(' ')}" data-date="${storage.getDateKey(date)}">
                    <div class="day-name">${dayNames[date.getDay()]}</div>
                    <div class="day-number">${date.getDate()}</div>
                    <div class="day-calories">${Math.round(dayTotals.calories)}<span>kcal</span></div>
                </div>
            `;
        }

        container.innerHTML = html;

        // Update stats
        const avgCalories = totalItemsWeek > 0 ? Math.round(totalCaloriesWeek / 7) : 0;
        if (this.elements.weeklyAverage) {
            this.elements.weeklyAverage.textContent = `${avgCalories} kcal`;
        }
        if (this.elements.totalItemsWeek) {
            this.elements.totalItemsWeek.textContent = `${totalItemsWeek} items`;
        }
        if (this.elements.daysOnGoal) {
            this.elements.daysOnGoal.textContent = `${daysOnGoal} / 7`;
        }

        return { totalCaloriesWeek, totalItemsWeek, daysOnGoal };
    }

    // Render Food Log
    renderFoodLog(entries, totals, goals, hasAnyData = false) {
        const list = this.elements.loggedMealsList;
        const emptyState = this.elements.foodlogEmptyState;
        const loggedCount = document.getElementById('loggedCount');
        const clearAllBtn = document.getElementById('clearAllBtn');

        // Update today's date display
        const todayDate = document.getElementById('todayDate');
        if (todayDate) {
            const now = new Date();
            todayDate.textContent = now.toLocaleDateString('en-US', { 
                weekday: 'long', 
                month: 'short', 
                day: 'numeric' 
            });
        }

        // Update logged count
        if (loggedCount) {
            loggedCount.textContent = entries?.length || 0;
        }

        // Show/hide clear all button
        if (clearAllBtn) {
            clearAllBtn.style.display = entries && entries.length > 0 ? 'inline-flex' : 'none';
        }

        // Show/hide sections based on whether there's data today
        if (entries && entries.length > 0) {
            if (emptyState) emptyState.classList.remove('show');
            if (list) list.style.display = 'block';

            list.innerHTML = entries.map(entry => `
                <div class="logged-item" data-entry-id="${entry.id}">
                    <img src="${entry.image || 'https://via.placeholder.com/56'}" 
                         alt="${entry.name}" 
                         class="logged-item-image"
                         onerror="this.src='https://via.placeholder.com/56'">
                    <div class="logged-item-info">
                        <h4>${entry.name}</h4>
                        <p class="logged-item-meta">
                            <span>${entry.servings || 1} serving</span>
                            <span class="dot">•</span>
                            <span class="item-type">${entry.type === 'product' ? 'Product' : 'Recipe'}</span>
                        </p>
                        <span class="logged-time">${new Date(entry.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                    <div class="logged-item-nutrition">
                        <div class="calories-main">
                            <span class="cal-value">${entry.calories}</span>
                            <span class="cal-label">kcal</span>
                        </div>
                        <div class="macros-secondary">
                            <span>${entry.protein}g P</span>
                            <span>${entry.carbs}g C</span>
                            <span>${entry.fats}g F</span>
                        </div>
                    </div>
                    <button class="btn-remove-item" data-entry-id="${entry.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `).join('');
        } else {
            if (emptyState) emptyState.classList.add('show');
            if (list) list.style.display = 'none';
        }

        // Update nutrition bars
        this.updateNutritionBars(totals, goals);
    }

    updateNutritionBars(totals, goals) {
        const caloriesPercent = Math.min(Math.round((totals.calories / goals.calories) * 100), 100);
        const proteinPercent = Math.min(Math.round((totals.protein / goals.protein) * 100), 100);
        const carbsPercent = Math.min(Math.round((totals.carbs / goals.carbs) * 100), 100);
        const fatsPercent = Math.min(Math.round((totals.fats / goals.fats) * 100), 100);

        // Update totals
        const totalCalories = document.getElementById('totalCalories');
        const totalProtein = document.getElementById('totalProtein');
        const totalCarbs = document.getElementById('totalCarbs');
        const totalFats = document.getElementById('totalFats');

        if (totalCalories) totalCalories.textContent = `${Math.round(totals.calories)} kcal`;
        if (totalProtein) totalProtein.textContent = `${Math.round(totals.protein)} g`;
        if (totalCarbs) totalCarbs.textContent = `${Math.round(totals.carbs)} g`;
        if (totalFats) totalFats.textContent = `${Math.round(totals.fats)} g`;

        // Update percentages
        const caloriesPercentEl = document.getElementById('caloriesPercent');
        const proteinPercentEl = document.getElementById('proteinPercent');
        const carbsPercentEl = document.getElementById('carbsPercent');
        const fatsPercentEl = document.getElementById('fatsPercent');

        if (caloriesPercentEl) caloriesPercentEl.textContent = `${caloriesPercent}%`;
        if (proteinPercentEl) proteinPercentEl.textContent = `${proteinPercent}%`;
        if (carbsPercentEl) carbsPercentEl.textContent = `${carbsPercent}%`;
        if (fatsPercentEl) fatsPercentEl.textContent = `${fatsPercent}%`;

        // Update progress bars
        const caloriesBar = document.getElementById('caloriesBar');
        const proteinBar = document.getElementById('proteinBar');
        const carbsBar = document.getElementById('carbsBar');
        const fatsBar = document.getElementById('fatsBar');

        if (caloriesBar) caloriesBar.style.width = `${caloriesPercent}%`;
        if (proteinBar) proteinBar.style.width = `${proteinPercent}%`;
        if (carbsBar) carbsBar.style.width = `${carbsPercent}%`;
        if (fatsBar) fatsBar.style.width = `${fatsPercent}%`;

        // Change color if over 100%
        if (totals.calories > goals.calories && totalCalories) {
            totalCalories.style.color = 'var(--calories-color)';
        }
    }

    // Render Products
    renderProducts(products, searchInfo = '') {
        const container = this.elements.productsResults;
        const resultsHeader = this.elements.resultsHeader;
        const resultsCount = this.elements.resultsCount;
        
        if (!container) return;

        // Update results count
        if (resultsHeader && resultsCount) {
            if (products && products.length > 0) {
                resultsHeader.style.display = 'block';
                resultsCount.textContent = `Found ${products.length} products${searchInfo ? ' in ' + searchInfo : ''}`;
            } else {
                resultsHeader.style.display = 'none';
            }
        }

        if (!products || products.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="grid-column: 1/-1;">
                    <i class="fas fa-box-open"></i>
                    <h3>No products found</h3>
                    <p>Try searching with different terms or browse by category</p>
                </div>
            `;
            return;
        }

        const gradeColors = {
            'a': '#1e8f4e', 'b': '#60ac0e', 'c': '#eeae0e', 'd': '#ff6f1e', 'e': '#df1f1f'
        };

        container.innerHTML = products.map((product, index) => {
            const nutrients = product.nutrients || {};
            const calories = Math.round(nutrients.calories || 0);
            const protein = Math.round(nutrients.protein || 0);
            const carbs = Math.round(nutrients.carbs || 0);
            const fat = Math.round(nutrients.fat || 0);
            const sugar = Math.round(nutrients.sugar || nutrients.sugars || 0);
            const weight = product.quantity || product.weight || '';

            const productData = {
                id: product.barcode || product.id || product.code,
                barcode: product.barcode || product.code,
                name: product.name || product.product_name || 'Unknown Product',
                image: product.image || product.image_url || '',
                brand: product.brand || product.brands || '',
                nutritionGrade: product.nutritionGrade || product.nutrition_grade_fr || '',
                category: 'Product',
                calories,
                protein,
                carbs,
                fats: fat,
                type: 'product'
            };

            const grade = productData.nutritionGrade?.toLowerCase();
            const gradeColor = gradeColors[grade] || '#6b7280';

            return `
                <div class="product-card" data-product='${JSON.stringify(productData).replace(/'/g, "&#39;")}'>
                    <div class="product-card-image">
                        ${productData.image ? 
                            `<img src="${productData.image}" alt="${productData.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                             <i class="fas fa-box" style="display: none;"></i>` :
                            `<i class="fas fa-box"></i>`
                        }
                        ${grade ? 
                            `<span class="nutri-score-badge score-${grade}">Nutri-Score ${grade.toUpperCase()}</span>` : 
                            ''
                        }
                        <span class="product-number-badge" style="background: ${gradeColor}">${index + 1}</span>
                    </div>
                    <div class="product-card-content">
                        ${productData.brand ? `<p class="product-brand">${productData.brand}</p>` : ''}
                        <h3 class="product-card-title">${productData.name}</h3>
                        <div class="product-meta">
                            ${weight ? `<span><i class="fas fa-weight-hanging"></i> ${weight}</span>` : ''}
                            <span><i class="fas fa-fire"></i> ${calories} kcal/100g</span>
                        </div>
                        <div class="product-nutrition-row">
                            <div class="nutrition-pill protein">
                                ${protein}g
                                <span>Protein</span>
                            </div>
                            <div class="nutrition-pill carbs">
                                ${carbs}g
                                <span>Carbs</span>
                            </div>
                            <div class="nutrition-pill fat">
                                ${fat}g
                                <span>Fat</span>
                            </div>
                            <div class="nutrition-pill sugar">
                                ${sugar}g
                                <span>Sugar</span>
                            </div>
                        </div>
                        <button class="btn-add-product" data-product='${JSON.stringify(productData).replace(/'/g, "&#39;")}'>
                            <i class="fas fa-plus"></i> Add to Log
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    formatDate(date) {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const dateStr = date.toDateString();
        
        if (dateStr === today.toDateString()) return 'Today';
        if (dateStr === yesterday.toDateString()) return 'Yesterday';
        if (dateStr === tomorrow.toDateString()) return 'Tomorrow';
        
        return date.toLocaleDateString('en-US', { weekday: 'long' });
    }

    formatDateFull(date) {
        return date.toLocaleDateString('en-US', { 
            month: 'long', 
            day: 'numeric',
            year: 'numeric'
        });
    }
}

// ===== Main Application Class =====
class NutriPlanApp {
    constructor() {
        this.router = new Router();
        this.api = new APIService();
        this.storage = new StorageManager();
        this.ui = new UIManager();
        
        this.currentDate = new Date();
        this.allMeals = [];
        this.filteredMeals = [];
        this.categories = [];
        this.areas = [];
        this.selectedCategory = '';
        this.selectedArea = '';
        this.searchDebounceTimer = null;

        this.init();
    }

    async init() {
        this.setupRoutes();
        this.setupEventListeners();
        await this.loadInitialData();
        this.hideSplashScreen();
    }

    hideSplashScreen() {
        const splash = document.getElementById('splashScreen');
        if (splash) {
            // Add a small delay for better UX
            setTimeout(() => {
                splash.classList.add('hidden');
                // Remove from DOM after animation
                setTimeout(() => {
                    splash.remove();
                }, 500);
            }, 800);
        }
    }

    setupRoutes() {
        this.router.addRoute('/', () => this.showHomePage());
        this.router.addRoute('/meal/:id', (params) => this.showMealDetails(params.id));
        this.router.addRoute('/foodlog', () => this.showFoodLogPage());
        this.router.addRoute('/scanner', () => this.showScannerPage());
    }

    setupEventListeners() {
        // Search
        this.ui.elements.searchMeals?.addEventListener('input', (e) => {
            clearTimeout(this.searchDebounceTimer);
            this.searchDebounceTimer = setTimeout(() => {
                this.handleSearch(e.target.value);
            }, 300);
        });

        // Areas filter chips
        this.ui.elements.areasFilter?.addEventListener('click', (e) => {
            const chip = e.target.closest('.area-chip');
            if (chip) {
                this.selectedArea = chip.dataset.area;
                this.applyFilters();
                
                // Update active state
                this.ui.elements.areasFilter.querySelectorAll('.area-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
            }
        });

        // Categories grid
        this.ui.elements.categoriesGrid?.addEventListener('click', (e) => {
            const card = e.target.closest('.category-card');
            if (card) {
                const category = card.dataset.category;
                if (this.selectedCategory === category) {
                    this.selectedCategory = '';
                    card.classList.remove('active');
                } else {
                    this.ui.elements.categoriesGrid.querySelectorAll('.category-card').forEach(c => c.classList.remove('active'));
                    this.selectedCategory = category;
                    card.classList.add('active');
                }
                this.applyFilters();
            }
        });

        // View toggle
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const view = btn.dataset.view;
                this.ui.elements.recipesGrid?.classList.toggle('list-view', view === 'list');
            });
        });

        // Back button
        this.ui.elements.backToHome?.addEventListener('click', () => {
            this.router.navigate('/');
        });

        // Recipe card clicks
        this.ui.elements.recipesGrid?.addEventListener('click', (e) => {
            const card = e.target.closest('.recipe-card');
            if (card) {
                const mealId = card.dataset.mealId;
                this.router.navigate(`/meal/${mealId}`);
            }
        });

        // Meal details - Log button (show modal)
        this.ui.elements.mealDetailsContainer?.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-log-meal-full');
            if (btn) {
                const mealData = JSON.parse(btn.dataset.meal);
                this.ui.showLogMealModal(mealData);
            }
        });

        // Log Meal Modal - Servings control
        this.ui.elements.decreaseServings?.addEventListener('click', () => {
            const input = this.ui.elements.servingsInput;
            const currentValue = parseInt(input.value) || 1;
            if (currentValue > 1) {
                input.value = currentValue - 1;
                this.ui.updateNutritionPreview(currentValue - 1);
            }
        });

        this.ui.elements.increaseServings?.addEventListener('click', () => {
            const input = this.ui.elements.servingsInput;
            const currentValue = parseInt(input.value) || 1;
            if (currentValue < 10) {
                input.value = currentValue + 1;
                this.ui.updateNutritionPreview(currentValue + 1);
            }
        });

        this.ui.elements.servingsInput?.addEventListener('change', (e) => {
            let value = parseInt(e.target.value) || 1;
            value = Math.max(1, Math.min(10, value));
            e.target.value = value;
            this.ui.updateNutritionPreview(value);
        });

        // Log Meal Modal - Cancel
        this.ui.elements.cancelLogMeal?.addEventListener('click', () => {
            this.ui.hideLogMealModal();
        });

        // Log Meal Modal - Confirm
        this.ui.elements.confirmLogMeal?.addEventListener('click', () => {
            const servings = parseInt(this.ui.elements.servingsInput.value) || 1;
            this.logMealWithServings(servings);
        });

        // Close modal on overlay click
        this.ui.elements.logMealModal?.addEventListener('click', (e) => {
            if (e.target === this.ui.elements.logMealModal) {
                this.ui.hideLogMealModal();
            }
        });

        this.ui.elements.successModal?.addEventListener('click', (e) => {
            if (e.target === this.ui.elements.successModal) {
                this.ui.hideSuccessModal();
            }
        });

        // Food Log - Date navigation
        this.ui.elements.prevDay?.addEventListener('click', () => {
            this.currentDate.setDate(this.currentDate.getDate() - 1);
            this.updateFoodLog();
        });

        this.ui.elements.nextDay?.addEventListener('click', () => {
            this.currentDate.setDate(this.currentDate.getDate() + 1);
            this.updateFoodLog();
        });

        // Food Log - Weekly calendar day click
        this.ui.elements.weeklyCalendar?.addEventListener('click', (e) => {
            const dayEl = e.target.closest('.calendar-day');
            if (dayEl) {
                const dateKey = dayEl.dataset.date;
                if (dateKey) {
                    this.currentDate = new Date(dateKey);
                    this.updateFoodLog();
                }
            }
        });

        // Food Log - Remove meal
        this.ui.elements.loggedMealsList?.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-remove-item');
            if (btn) {
                const entryId = btn.dataset.entryId;
                this.removeMealFromLog(entryId);
            }
        });

        // Food Log - Clear All
        document.getElementById('clearAllBtn')?.addEventListener('click', () => {
            this.showClearLogModal();
        });

        // Clear Log Modal - Confirm
        document.getElementById('confirmClearLog')?.addEventListener('click', () => {
            this.clearAllMeals();
            this.hideClearLogModal();
        });

        // Clear Log Modal - Cancel
        document.getElementById('cancelClearLog')?.addEventListener('click', () => {
            this.hideClearLogModal();
        });

        // Close modal when clicking outside
        document.getElementById('clearLogModal')?.addEventListener('click', (e) => {
            if (e.target.id === 'clearLogModal') {
                this.hideClearLogModal();
            }
        });

        // Scanner - Search by name
        this.ui.elements.searchProduct?.addEventListener('click', () => {
            this.searchProducts();
        });

        this.ui.elements.productSearch?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchProducts();
            }
        });

        // Scanner - Lookup by barcode
        this.ui.elements.lookupBarcode?.addEventListener('click', () => {
            this.lookupBarcode();
        });

        this.ui.elements.barcodeSearch?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.lookupBarcode();
            }
        });

        // Scanner - Category buttons
        this.ui.elements.productCategories?.addEventListener('click', (e) => {
            const btn = e.target.closest('.category-btn');
            if (btn) {
                const category = btn.dataset.category;
                this.searchProductsByCategory(category, btn.textContent.trim());
            }
        });

        // Scanner - Nutri-Score filter
        document.querySelectorAll('.nutri-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.nutri-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                // Could filter current results by nutri-score here
            });
        });

        // Scanner - Add product
        this.ui.elements.productsResults?.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-add-product');
            if (btn) {
                e.stopPropagation();
                const productData = JSON.parse(btn.dataset.product);
                this.logProduct(productData);
            }
        });

        // Navigation links
        document.querySelectorAll('.nav-item').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const href = link.getAttribute('href');
                window.location.hash = href.replace('#', '');
            });
        });
    }

    async loadInitialData() {
        try {
            const [categories, areas] = await Promise.all([
                this.api.getCategories(),
                this.api.getAreas()
            ]);

            this.categories = categories;
            this.areas = areas;

            this.ui.renderCategories(categories);
            this.ui.renderAreasFilter(areas);
        } catch (error) {
            console.error('Failed to load initial data:', error);
        }
    }

    async showHomePage() {
        this.ui.showPage('home');
        
        if (this.allMeals.length === 0) {
            this.ui.showLoading(this.ui.elements.homeLoading);
            this.ui.elements.recipesGrid.innerHTML = '';

            try {
                this.allMeals = await this.api.getRandomMeals(CONFIG.ITEMS_PER_PAGE);
                this.filteredMeals = [...this.allMeals];
                this.ui.renderRecipes(this.filteredMeals);
            } catch (error) {
                this.ui.showToast('Failed to load recipes', 'error');
            } finally {
                this.ui.hideLoading(this.ui.elements.homeLoading);
            }
        }
    }

    async showMealDetails(mealId) {
        this.ui.showPage('mealDetails');
        this.ui.elements.mealDetailsContainer.innerHTML = `
            <div class="loading" style="grid-column: span 2;">
                <div class="spinner"></div>
                <p>Loading recipe details...</p>
            </div>
        `;

        try {
            const meal = await this.api.getMealById(mealId);
            if (meal) {
                this.ui.renderMealDetails(meal);
            } else {
                this.ui.showToast('Recipe not found', 'error');
                this.router.navigate('/');
            }
        } catch (error) {
            this.ui.showToast('Failed to load recipe details', 'error');
            this.router.navigate('/');
        }
    }

    showFoodLogPage() {
        this.ui.showPage('foodlog');
        this.updateFoodLog();
    }

    showScannerPage() {
        this.ui.showPage('scanner');
    }

    async handleSearch(query) {
        if (!query.trim()) {
            this.filteredMeals = [...this.allMeals];
            this.ui.renderRecipes(this.filteredMeals);
            return;
        }

        this.ui.showLoading(this.ui.elements.homeLoading);
        this.ui.elements.recipesGrid.innerHTML = '';

        try {
            const results = await this.api.searchMeals(query);
            this.filteredMeals = results.slice(0, CONFIG.ITEMS_PER_PAGE);
            this.ui.renderRecipes(this.filteredMeals, `"${query}"`);
        } catch (error) {
            this.ui.showToast('Search failed', 'error');
        } finally {
            this.ui.hideLoading(this.ui.elements.homeLoading);
        }
    }

    async applyFilters() {
        this.ui.showLoading(this.ui.elements.homeLoading);
        this.ui.elements.recipesGrid.innerHTML = '';

        try {
            let meals = [];
            let filterInfo = '';

            if (this.selectedCategory || this.selectedArea) {
                meals = await this.api.filterMeals(this.selectedCategory, this.selectedArea);
                
                if (this.selectedArea && this.selectedCategory) {
                    filterInfo = `${this.selectedArea} ${this.selectedCategory}`;
                } else if (this.selectedArea) {
                    filterInfo = this.selectedArea;
                } else if (this.selectedCategory) {
                    filterInfo = this.selectedCategory;
                }
            } else {
                meals = [...this.allMeals];
            }

            this.filteredMeals = meals.slice(0, CONFIG.ITEMS_PER_PAGE);
            this.ui.renderRecipes(this.filteredMeals, filterInfo);
        } catch (error) {
            this.ui.showToast('Failed to apply filters', 'error');
        } finally {
            this.ui.hideLoading(this.ui.elements.homeLoading);
        }
    }

    logMeal(mealData) {
        // Show modal instead of directly logging
        this.ui.showLogMealModal(mealData);
    }

    logMealWithServings(servings) {
        const mealData = this.ui.currentMealData;
        if (!mealData) return;

        const totalCalories = (mealData.calories || 0) * servings;
        const totalProtein = (mealData.protein || 0) * servings;
        const totalCarbs = (mealData.carbs || 0) * servings;
        const totalFats = (mealData.fats || mealData.fat || 0) * servings;

        this.storage.addMealToLog({
            id: mealData.id || mealData.idMeal,
            name: mealData.name || mealData.strMeal,
            image: mealData.thumbnail || mealData.strMealThumb || mealData.image,
            category: mealData.category || mealData.strCategory,
            calories: totalCalories,
            protein: totalProtein,
            carbs: totalCarbs,
            fats: totalFats,
            servings: servings,
            type: 'meal'
        });

        // Hide log modal and show success modal
        this.ui.hideLogMealModal();
        this.ui.showSuccessModal(mealData.name, servings, totalCalories);
    }

    logProduct(productData) {
        this.storage.addMealToLog({
            id: productData.id,
            name: productData.name,
            image: productData.image,
            category: productData.category || 'Product',
            calories: productData.calories,
            protein: productData.protein,
            carbs: productData.carbs,
            fats: productData.fats,
            type: 'product'
        });

        this.ui.showToast('Product added to your food log!', 'success');
    }

    removeMealFromLog(entryId) {
        this.storage.removeMealFromLog(entryId, this.currentDate);
        this.updateFoodLog();
        this.ui.showToast('Item removed from log', 'warning');
    }

    clearAllMeals() {
        const entries = this.storage.getDayLog(this.currentDate);
        if (entries && entries.length > 0) {
            this.storage.clearDayLog(this.currentDate);
            this.updateFoodLog();
            this.ui.showToast('All items cleared from today\'s log', 'warning');
        }
    }

    showClearLogModal() {
        const modal = document.getElementById('clearLogModal');
        if (modal) {
            modal.classList.add('active');
        }
    }

    hideClearLogModal() {
        const modal = document.getElementById('clearLogModal');
        if (modal) {
            modal.classList.remove('active');
        }
    }

    updateFoodLog() {
        const entries = this.storage.getDayLog(this.currentDate);
        const totals = this.storage.getDayTotals(this.currentDate);
        const goals = this.storage.getGoals();

        // Render weekly calendar
        this.ui.renderWeeklyCalendar(this.storage, this.currentDate);

        // Update current date label
        if (this.ui.elements.currentDateLabel) {
            this.ui.elements.currentDateLabel.textContent = this.ui.formatDate(this.currentDate);
        }

        // Render food log
        this.ui.renderFoodLog(entries, totals, goals);
    }

    async searchProducts() {
        const query = this.ui.elements.productSearch?.value.trim();
        if (!query) {
            this.ui.showToast('Please enter a product name', 'warning');
            return;
        }

        this.ui.showLoading(this.ui.elements.scannerLoading);
        this.ui.elements.productsResults.innerHTML = '';

        try {
            const products = await this.api.searchProducts(query);
            this.ui.renderProducts(products, `"${query}"`);
        } catch (error) {
            this.ui.showToast('Product search failed', 'error');
        } finally {
            this.ui.hideLoading(this.ui.elements.scannerLoading);
        }
    }

    async lookupBarcode() {
        const barcode = this.ui.elements.barcodeSearch?.value.trim();
        if (!barcode) {
            this.ui.showToast('Please enter a barcode number', 'warning');
            return;
        }

        this.ui.showLoading(this.ui.elements.scannerLoading);
        this.ui.elements.productsResults.innerHTML = '';

        try {
            const product = await this.api.getProductByBarcode(barcode);
            if (product) {
                this.ui.renderProducts([product], `barcode ${barcode}`);
            } else {
                this.ui.renderProducts([], '');
                this.ui.showToast('Product not found for this barcode', 'warning');
            }
        } catch (error) {
            this.ui.showToast('Barcode lookup failed', 'error');
        } finally {
            this.ui.hideLoading(this.ui.elements.scannerLoading);
        }
    }

    async searchProductsByCategory(categoryId, categoryName) {
        this.ui.showLoading(this.ui.elements.scannerLoading);
        this.ui.elements.productsResults.innerHTML = '';

        try {
            const products = await this.api.getProductsByCategory(categoryId);
            this.ui.renderProducts(products, categoryName);
        } catch (error) {
            this.ui.showToast('Failed to load category products', 'error');
        } finally {
            this.ui.hideLoading(this.ui.elements.scannerLoading);
        }
    }
}

// ===== Initialize Application =====
document.addEventListener('DOMContentLoaded', () => {
    window.app = new NutriPlanApp();
});
