// カートシステム - GameHub
class CartSystem {
    constructor() {
        this.cart = {};
        this.initializeCart();
    }

    // カート初期化
    initializeCart() {
        this.loadCartFromStorage();
        this.updateCartUI();
    }

    // ローカルストレージからカート情報を読み込み
    loadCartFromStorage() {
        const currentUser = authSystem ? authSystem.getCurrentUser() : null;
        if (currentUser) {
            const cartKey = `gamehub_cart_${currentUser.email}`;
            const savedCart = localStorage.getItem(cartKey);
            this.cart = savedCart ? JSON.parse(savedCart) : {};
            
            // 非ログイン時のカートがあれば統合
            const guestCartKey = 'gamehub_cart_guest';
            const guestCart = localStorage.getItem(guestCartKey);
            if (guestCart) {
                const guestCartData = JSON.parse(guestCart);
                this.mergeGuestCart(guestCartData);
                localStorage.removeItem(guestCartKey); // ゲストカートを削除
            }
        } else {
            // 非ログイン時はゲスト用カートを使用
            const guestCartKey = 'gamehub_cart_guest';
            const savedCart = localStorage.getItem(guestCartKey);
            this.cart = savedCart ? JSON.parse(savedCart) : {};
        }
        this.updateCartUI();
    }

    // カート情報をローカルストレージに保存
    saveCartToStorage() {
        const currentUser = authSystem ? authSystem.getCurrentUser() : null;
        if (currentUser) {
            const cartKey = `gamehub_cart_${currentUser.email}`;
            localStorage.setItem(cartKey, JSON.stringify(this.cart));
        } else {
            // 非ログイン時はゲスト用カートに保存
            const guestCartKey = 'gamehub_cart_guest';
            localStorage.setItem(guestCartKey, JSON.stringify(this.cart));
        }
    }

    // ゲストカートとユーザーカートを統合
    mergeGuestCart(guestCart) {
        Object.keys(guestCart).forEach(gameId => {
            if (this.cart[gameId]) {
                // 既存の商品がある場合は数量を追加
                this.cart[gameId].quantity += guestCart[gameId].quantity;
            } else {
                // 新しい商品の場合は追加
                this.cart[gameId] = guestCart[gameId];
            }
        });
        
        // カートを保存
        this.saveCartToStorage();
        
        // 統合メッセージを表示
        if (Object.keys(guestCart).length > 0) {
            authSystem.showMessage('ゲスト時のカート商品を統合しました', 'success');
        }
    }

    // カートにアイテムを追加
    addToCart(gameId, quantity = 1) {
        // 非ログイン時でもカートに追加可能（ゲストカートとして保存）

        // ゲーム情報を取得
        const game = this.getGameById(gameId);
        if (!game) {
            authSystem.showMessage('ゲームが見つかりません', 'error');
            return false;
        }

        // カートに追加
        if (this.cart[gameId]) {
            this.cart[gameId].quantity += quantity;
        } else {
            this.cart[gameId] = {
                game: game,
                quantity: quantity,
                addedAt: new Date().toISOString()
            };
        }

        this.saveCartToStorage();
        this.updateCartUI();
        
        // VIP割引を適用（ログイン時のみ）
        const currentUser = authSystem ? authSystem.getCurrentUser() : null;
        const discount = currentUser && currentUser.isVIP ? 15 : 0;
        const discountText = discount > 0 ? ` (VIP${discount}%OFF適用)` : '';
        
        // ログイン状態に応じたメッセージ
        let message = `${game.name}をカートに追加しました${discountText}`;
        if (!currentUser) {
            message += ' (ログインすると特典が適用されます)';
        }
        
        authSystem.showMessage(message, 'success');
        return true;
    }

    // カートからアイテムを削除
    removeFromCart(gameId) {
        if (this.cart[gameId]) {
            const gameName = this.cart[gameId].game.name;
            delete this.cart[gameId];
            this.saveCartToStorage();
            this.updateCartUI();
            authSystem.showMessage(`${gameName}をカートから削除しました`, 'info');
        }
    }

    // カートのアイテム数量を更新
    updateQuantity(gameId, quantity) {
        if (this.cart[gameId] && quantity > 0) {
            this.cart[gameId].quantity = quantity;
            this.saveCartToStorage();
            this.updateCartUI();
        } else if (quantity <= 0) {
            this.removeFromCart(gameId);
        }
    }

    // カートをクリア
    clearCart() {
        this.cart = {};
        this.saveCartToStorage();
        this.updateCartUI();
    }

    // カートアイテム数を取得
    getCartCount() {
        return Object.values(this.cart).reduce((total, item) => total + item.quantity, 0);
    }

    // カート合計金額を計算
    getCartTotal() {
        const currentUser = authSystem ? authSystem.getCurrentUser() : null;
        const vipDiscount = currentUser && currentUser.isVIP ? 0.15 : 0;
        
        let subtotal = 0;
        Object.values(this.cart).forEach(item => {
            subtotal += item.game.price * item.quantity;
        });
        
        const discount = subtotal * vipDiscount;
        const total = subtotal - discount;
        
        return {
            subtotal: subtotal,
            discount: discount,
            total: total
        };
    }

    // ゲーム情報を取得
    getGameById(gameId) {
        // index.htmlの注目ゲームに対応する固定データ
        const featuredGames = [
            { id: 1, name: 'アドベンチャークエスト', price: 5980, icon: '🎮', category: 'アクション', platform: 'PC / PlayStation / Xbox' },
            { id: 2, name: 'スピードレーサー', price: 4580, icon: '🏎️', category: 'レーシング', platform: 'PC / Nintendo Switch' },
            { id: 3, name: 'ファンタジーキングダム', price: 7280, icon: '🗡️', category: 'RPG', platform: 'PC / PlayStation' },
            { id: 4, name: 'マジックパズル', price: 1980, icon: '🧩', category: 'パズル', platform: 'PC / Mobile' },
            { id: 5, name: 'スペースバトル', price: 6480, icon: '🚀', category: 'アクション', platform: 'PC / Xbox' },
            { id: 6, name: 'アーチャーヒーロー', price: 3980, icon: '🏹', category: 'アクション', platform: 'PC / Nintendo Switch' }
        ];

        // まず注目ゲームから検索
        let game = featuredGames.find(game => game.id == gameId);
        
        // 見つからない場合は、gameDatabase が利用可能な場合はそれを使用
        if (!game && typeof gameDatabase !== 'undefined' && gameDatabase.length > 0) {
            game = gameDatabase.find(game => game.id == gameId);
        }
        
        // それでも見つからない場合は、フォールバック
        if (!game) {
            const fallbackGames = this.generateFallbackGames();
            game = fallbackGames.find(game => game.id == gameId);
        }
        
        return game;
    }

    // フォールバック用のゲームデータ生成
    generateFallbackGames() {
        const gameCategories = ['アクション', 'RPG', 'レーシング', 'パズル', 'ストラテジー', 'スポーツ', 'シミュレーション'];
        const platforms = ['PC', 'PlayStation', 'Xbox', 'Nintendo Switch', 'Mobile'];
        const gameIcons = ['🎮', '🏎️', '🗡️', '🧩', '🚀', '🏹', '⚔️', '🎯', '🏆', '🎲', '🔫', '🛡️'];
        const gameNames = [
            'アドベンチャークエスト', 'スピードレーサー', 'ファンタジーキングダム', 'マジックパズル', 'スペースバトル',
            'アーチャーヒーロー', 'ドラゴンソード', 'レーシングマスター', 'パズルワールド', 'スターウォーズ',
            'ナイトクエスト', 'サッカーチャンピオン', 'フライトシミュレーター', 'ゾンビハンター', 'カードバトル',
            'タワーディフェンス', 'フィッシングマスター', 'クッキングシェフ', 'ダンシングスター', 'ミュージックビート'
        ];
        
        // シードベースのランダム関数（games.htmlとgame-detail.htmlと統一）
        function seededRandom(seed) {
            const x = Math.sin(seed) * 10000;
            return x - Math.floor(x);
        }
        
        const games = [];
        for (let i = 1; i <= 100; i++) {
            // games.htmlとgame-detail.htmlと同じシード値を使用
            const categorySeed = i * 7 + 13;
            const platformSeed = i * 11 + 17;
            const iconSeed = i * 13 + 19;
            const nameSeed = i * 17 + 23;
            const priceSeed = i * 19 + 29;
            const ratingSeed = i * 23 + 31;

            const category = gameCategories[Math.floor(seededRandom(categorySeed) * gameCategories.length)];
            const platform = platforms[Math.floor(seededRandom(platformSeed) * platforms.length)];
            const icon = gameIcons[Math.floor(seededRandom(iconSeed) * gameIcons.length)];
            const baseName = gameNames[Math.floor(seededRandom(nameSeed) * gameNames.length)];
            const price = Math.floor(seededRandom(priceSeed) * 8000) + 1000;
            const rating = (seededRandom(ratingSeed) * 2 + 3).toFixed(1);
            
            games.push({
                id: i,
                name: `${baseName} ${i}`,
                category: category,
                platform: platform,
                price: price,
                rating: parseFloat(rating),
                icon: icon,
                stars: '★'.repeat(Math.floor(rating)) + '☆'.repeat(5 - Math.floor(rating))
            });
        }
        return games;
    }

    // カートUIを更新
    updateCartUI() {
        const cartBtn = document.querySelector('.cart-btn');
        if (cartBtn) {
            const count = this.getCartCount();
            cartBtn.innerHTML = `🛒 カート (${count})`;
        }

        // カートページの場合は詳細更新
        if (window.location.pathname.includes('cart.html')) {
            this.renderCartPage();
        }
    }

    // カートページレンダリング
    renderCartPage() {
        const cartContainer = document.getElementById('cartContainer');
        if (!cartContainer) return;

        const cartItems = Object.values(this.cart);
        const totals = this.getCartTotal();
        const currentUser = authSystem ? authSystem.getCurrentUser() : null;

        if (cartItems.length === 0) {
            const loginPrompt = currentUser ? '' : `
                <div style="background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 8px; padding: 1rem; margin-bottom: 1rem;">
                    <p style="margin: 0; color: #856404;">
                        💡 <strong>ヒント:</strong> ログインすると、カートの商品が保存され、VIP特典も利用できます！
                        <a href="login.html" style="color: #007bff; text-decoration: none; font-weight: bold;">ログインする</a>
                    </p>
                </div>
            `;
            
            cartContainer.innerHTML = `
                ${loginPrompt}
                <div class="empty-cart">
                    <div class="empty-cart-icon">🛒</div>
                    <h2>カートは空です</h2>
                    <p>お気に入りのゲームを見つけてカートに追加しましょう！</p>
                    <a href="games.html" class="shop-button">ゲームを探す</a>
                </div>
            `;
            return;
        }

        // 非ログイン時の案内メッセージ
        const loginPrompt = currentUser ? '' : `
            <div style="background: #e3f2fd; border: 1px solid #90caf9; border-radius: 8px; padding: 1rem; margin-bottom: 1.5rem;">
                <p style="margin: 0; color: #1565c0;">
                    🔒 <strong>ログインのご案内:</strong> ログインすると商品が保存され、VIP特典（15%OFF）も利用できます！
                    <a href="login.html" style="color: #0d47a1; text-decoration: none; font-weight: bold; margin-left: 0.5rem;">ログインする</a>
                </p>
            </div>
        `;

        let cartHTML = `
            ${loginPrompt}
            <div class="cart-header">
                <h2>🛒 ショッピングカート</h2>
                <button class="clear-cart-btn" onclick="cartSystem.clearCart()">全て削除</button>
            </div>
            <div class="cart-items">
        `;

        cartItems.forEach(item => {
            const itemTotal = item.game.price * item.quantity;
            cartHTML += `
                <div class="cart-item">
                    <div class="item-image">${item.game.icon}</div>
                    <div class="item-details">
                        <h3>${item.game.name}</h3>
                        <p class="item-platform">${item.game.platform}</p>
                        <p class="item-category">${item.game.category}</p>
                    </div>
                    <div class="item-quantity">
                        <button onclick="cartSystem.updateQuantity(${item.game.id}, ${item.quantity - 1})">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="cartSystem.updateQuantity(${item.game.id}, ${item.quantity + 1})">+</button>
                    </div>
                    <div class="item-price">
                        <span class="unit-price">¥${item.game.price.toLocaleString()}</span>
                        <span class="total-price">¥${itemTotal.toLocaleString()}</span>
                    </div>
                    <div class="item-actions">
                        <button class="remove-btn" onclick="cartSystem.removeFromCart(${item.game.id})">🗑️</button>
                    </div>
                </div>
            `;
        });

        cartHTML += `
            </div>
            <div class="cart-summary">
                <div class="summary-details">
                    <div class="summary-row">
                        <span>小計:</span>
                        <span>¥${totals.subtotal.toLocaleString()}</span>
                    </div>
                    ${currentUser && currentUser.isVIP ? `
                        <div class="summary-row discount">
                            <span>VIP割引 (15%):</span>
                            <span>-¥${totals.discount.toLocaleString()}</span>
                        </div>
                    ` : ''}
                    <div class="summary-row total">
                        <span>合計:</span>
                        <span>¥${totals.total.toLocaleString()}</span>
                    </div>
                </div>
                <div class="checkout-section">
                    <button class="checkout-btn" onclick="cartSystem.checkout()">
                        ${currentUser ? '決済に進む' : 'ログインして決済'}
                    </button>
                    <a href="games.html" class="continue-shopping">ショッピングを続ける</a>
                </div>
            </div>
        `;

        cartContainer.innerHTML = cartHTML;
    }

    // 決済処理
    checkout() {
        // ログインチェック
        const currentUser = authSystem ? authSystem.getCurrentUser() : null;
        if (!currentUser) {
            authSystem.showMessage('決済にはログインが必要です', 'warning');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1000);
            return;
        }

        if (Object.keys(this.cart).length === 0) {
            authSystem.showMessage('カートが空です', 'warning');
            return;
        }

        const totals = this.getCartTotal();
        const itemCount = this.getCartCount();
        
        const vipText = currentUser.isVIP ? ' (VIP特典適用)' : '';
        const confirmMessage = `決済を開始しますか？${vipText}\n\n商品数: ${itemCount}点\n合計金額: ¥${totals.total.toLocaleString()}`;
        
        if (confirm(confirmMessage)) {
            // 決済処理をシミュレート
            authSystem.showMessage('決済処理中...', 'info');
            
            setTimeout(() => {
                // 購入履歴に追加（実際のシステムでは注文履歴に保存）
                this.addToOrderHistory();
                
                // カートをクリア
                this.clearCart();
                
                authSystem.showMessage('購入が完了しました！ありがとうございます。', 'success');
                
                // 成功ページにリダイレクト（またはモーダル表示）
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 2000);
            }, 2000);
        }
    }

    // 注文履歴に追加
    addToOrderHistory() {
        const currentUser = authSystem ? authSystem.getCurrentUser() : null;
        if (!currentUser) return;

        const orderKey = `gamehub_orders_${currentUser.email}`;
        const existingOrders = JSON.parse(localStorage.getItem(orderKey) || '[]');
        
        const newOrder = {
            id: Date.now(),
            date: new Date().toISOString(),
            items: Object.values(this.cart),
            totals: this.getCartTotal(),
            status: 'completed'
        };
        
        existingOrders.unshift(newOrder);
        localStorage.setItem(orderKey, JSON.stringify(existingOrders));
    }

    // カート情報を取得
    getCartInfo() {
        return {
            items: this.cart,
            count: this.getCartCount(),
            totals: this.getCartTotal()
        };
    }
}

// グローバルカートシステムインスタンス
let cartSystem;

// DOM読み込み完了後にカートシステムを初期化
document.addEventListener('DOMContentLoaded', function() {
    // 認証システムが読み込まれた後にカートシステムを初期化
    if (typeof authSystem !== 'undefined') {
        cartSystem = new CartSystem();
        window.cartSystem = cartSystem;
    } else {
        // 認証システムが読み込まれるまで待機
        const checkAuthSystem = setInterval(() => {
            if (typeof authSystem !== 'undefined') {
                cartSystem = new CartSystem();
                window.cartSystem = cartSystem;
                clearInterval(checkAuthSystem);
            }
        }, 100);
    }
});

// 既存のaddToCart関数を更新
function addToCart(gameId, event) {
    if (event) {
        event.stopPropagation();
    }
    
    if (window.cartSystem) {
        window.cartSystem.addToCart(gameId);
    } else {
        alert('システムエラー: カート機能が利用できません');
    }
}
