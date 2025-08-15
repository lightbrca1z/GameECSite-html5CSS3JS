// 認証システム - GameHub
class AuthSystem {
    constructor() {
        this.users = this.loadUsers();
        this.currentUser = this.loadCurrentUser();
        this.initializeAuth();
    }

    // ローカルストレージからユーザー情報を読み込み
    loadUsers() {
        const users = localStorage.getItem('gamehub_users');
        if (users) {
            return JSON.parse(users);
        } else {
            // デフォルトユーザーを作成
            const defaultUsers = {
                'admin@gamehub.com': {
                    email: 'admin@gamehub.com',
                    password: 'admin123',
                    name: '管理者',
                    joinDate: new Date().toISOString(),
                    isVIP: true,
                    avatar: '👨‍💼'
                },
                'user@example.com': {
                    email: 'user@example.com',
                    password: 'user123',
                    name: '田中太郎',
                    joinDate: new Date().toISOString(),
                    isVIP: false,
                    avatar: '🎮'
                }
            };
            this.saveUsers(defaultUsers);
            return defaultUsers;
        }
    }

    // ユーザー情報をローカルストレージに保存
    saveUsers(users) {
        localStorage.setItem('gamehub_users', JSON.stringify(users));
    }

    // 現在のユーザーを読み込み
    loadCurrentUser() {
        const currentUser = localStorage.getItem('gamehub_current_user');
        return currentUser ? JSON.parse(currentUser) : null;
    }

    // 現在のユーザーを保存
    saveCurrentUser(user) {
        localStorage.setItem('gamehub_current_user', JSON.stringify(user));
        this.currentUser = user;
    }

    // ログアウト
    logout() {
        localStorage.removeItem('gamehub_current_user');
        this.currentUser = null;
        this.updateAuthUI();
        
        // カートシステムをリセット
        if (window.cartSystem) {
            window.cartSystem.clearCart();
        }
        
        // ログアウト成功メッセージ
        this.showMessage('ログアウトしました', 'success');
        
        // ホームページにリダイレクト
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    }

    // ログイン
    login(email, password) {
        const user = this.users[email];
        if (user && user.password === password) {
            this.saveCurrentUser(user);
            this.updateAuthUI();
            
            // カートシステムを初期化
            if (window.cartSystem) {
                window.cartSystem.loadCartFromStorage();
            }
            
            return {
                success: true,
                message: `${user.name}さん、おかえりなさい！`,
                user: user
            };
        } else {
            return {
                success: false,
                message: 'メールアドレスまたはパスワードが正しくありません'
            };
        }
    }

    // ユーザー登録
    register(email, password, name) {
        if (this.users[email]) {
            return {
                success: false,
                message: 'このメールアドレスは既に登録されています'
            };
        }

        const newUser = {
            email: email,
            password: password,
            name: name,
            joinDate: new Date().toISOString(),
            isVIP: false,
            avatar: this.getRandomAvatar()
        };

        this.users[email] = newUser;
        this.saveUsers(this.users);
        
        return {
            success: true,
            message: '登録が完了しました！ログインしてください。',
            user: newUser
        };
    }

    // ランダムアバターを取得
    getRandomAvatar() {
        const avatars = ['🎮', '🎯', '🎲', '🎪', '🎨', '🎭', '🎺', '🎸', '🎤', '🎧'];
        return avatars[Math.floor(Math.random() * avatars.length)];
    }

    // 認証UI初期化
    initializeAuth() {
        this.updateAuthUI();
    }

    // 認証UI更新
    updateAuthUI() {
        // ナビゲーションの認証部分を更新
        const authElements = document.querySelectorAll('.auth-section');
        const cartBtn = document.querySelector('.cart-btn');
        
        authElements.forEach(element => {
            if (this.currentUser) {
                element.innerHTML = `
                    <div class="user-menu">
                        <button class="user-btn" onclick="toggleUserMenu()">
                            <span class="user-avatar">${this.currentUser.avatar}</span>
                            <span class="user-name">${this.currentUser.name}</span>
                            <span class="dropdown-arrow">▼</span>
                        </button>
                        <div class="user-dropdown" id="userDropdown">
                            <a href="#" onclick="showProfile()">👤 プロフィール</a>
                            <a href="cart.html">🛒 カート</a>
                            <a href="#" onclick="showOrderHistory()">📦 注文履歴</a>
                            ${this.currentUser.isVIP ? '<a href="#" onclick="showVIPBenefits()">💎 VIP特典</a>' : ''}
                            <hr>
                            <a href="#" onclick="authSystem.logout()">🚪 ログアウト</a>
                        </div>
                    </div>
                `;
            } else {
                element.innerHTML = `
                    <a href="login.html" class="login-btn">ログイン</a>
                    <a href="register.html" class="register-btn">新規登録</a>
                `;
            }
        });

        // カートボタンの更新
        if (cartBtn && this.currentUser) {
            const cartCount = window.cartSystem ? window.cartSystem.getCartCount() : 0;
            cartBtn.innerHTML = `🛒 カート (${cartCount})`;
            cartBtn.onclick = () => window.location.href = 'cart.html';
        } else if (cartBtn) {
            cartBtn.innerHTML = '🛒 カート (0)';
            cartBtn.onclick = () => {
                this.showMessage('ログインが必要です', 'warning');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 1000);
            };
        }
    }

    // メッセージ表示
    showMessage(message, type = 'info') {
        // 既存のメッセージを削除
        const existingMessage = document.querySelector('.auth-message');
        if (existingMessage) {
            existingMessage.remove();
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = `auth-message ${type}`;
        messageDiv.innerHTML = `
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">×</button>
        `;

        // メッセージスタイル
        messageDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            color: white;
            font-weight: bold;
            display: flex;
            align-items: center;
            gap: 1rem;
            animation: slideIn 0.3s ease;
            ${type === 'success' ? 'background: #28a745;' : ''}
            ${type === 'error' ? 'background: #dc3545;' : ''}
            ${type === 'warning' ? 'background: #ffc107; color: #333;' : ''}
            ${type === 'info' ? 'background: #007bff;' : ''}
        `;

        document.body.appendChild(messageDiv);

        // 3秒後に自動削除
        setTimeout(() => {
            if (messageDiv.parentElement) {
                messageDiv.remove();
            }
        }, 3000);
    }

    // ログイン状態確認
    isLoggedIn() {
        return this.currentUser !== null;
    }

    // 現在のユーザー取得
    getCurrentUser() {
        return this.currentUser;
    }

    // ユーザー情報更新
    updateUser(updatedData) {
        if (this.currentUser) {
            const updatedUser = { ...this.currentUser, ...updatedData };
            this.users[this.currentUser.email] = updatedUser;
            this.saveUsers(this.users);
            this.saveCurrentUser(updatedUser);
            this.updateAuthUI();
            return true;
        }
        return false;
    }
}

// ユーザーメニューの開閉
function toggleUserMenu() {
    const dropdown = document.getElementById('userDropdown');
    const userMenu = document.querySelector('.user-menu');
    
    if (dropdown && userMenu) {
        const isOpen = dropdown.style.display === 'block';
        
        if (isOpen) {
            dropdown.style.display = 'none';
            userMenu.classList.remove('open');
        } else {
            dropdown.style.display = 'block';
            userMenu.classList.add('open');
        }
    }
}

// プロフィール表示
function showProfile() {
    const user = authSystem.getCurrentUser();
    alert(`プロフィール情報\n\nお名前: ${user.name}\nメール: ${user.email}\n登録日: ${new Date(user.joinDate).toLocaleDateString()}\nVIP会員: ${user.isVIP ? 'はい' : 'いいえ'}`);
}

// 注文履歴表示
function showOrderHistory() {
    alert('注文履歴ページに移動します。\n\n過去の購入履歴をご確認いただけます。');
}

// VIP特典表示
function showVIPBenefits() {
    alert('VIP特典\n\n• 全商品15%OFF\n• 先行セール参加\n• 専用サポート\n• 無料配送');
}

// ドキュメント外クリックでメニューを閉じる
document.addEventListener('click', function(event) {
    const userMenu = document.querySelector('.user-menu');
    const dropdown = document.getElementById('userDropdown');
    
    if (userMenu && dropdown && !userMenu.contains(event.target)) {
        dropdown.style.display = 'none';
        userMenu.classList.remove('open');
    }
});

// アニメーション用CSS追加
const authStyles = document.createElement('style');
authStyles.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    /* 認証セクション全体のレイアウト */
    .auth-section {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        flex-shrink: 0;
    }

    /* ユーザーメニュー */
    .user-menu {
        position: relative;
        display: inline-block;
    }

    .user-btn {
        background: #007bff;
        color: white;
        border: none;
        padding: 0.5rem 1rem;
        border-radius: 25px;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        transition: all 0.3s ease;
        white-space: nowrap;
        min-height: 40px;
        font-size: 0.9rem;
    }

    .user-btn:hover {
        background: #0056b3;
        transform: translateY(-1px);
    }

    .user-avatar {
        font-size: 1.2rem;
        flex-shrink: 0;
    }

    .user-name {
        font-weight: 500;
        max-width: 100px;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .dropdown-arrow {
        font-size: 0.8rem;
        transition: transform 0.3s ease;
        flex-shrink: 0;
    }

    .user-menu.open .dropdown-arrow {
        transform: rotate(180deg);
    }

    .user-dropdown {
        display: none;
        position: absolute;
        top: calc(100% + 0.5rem);
        right: 0;
        background: white;
        border: 1px solid #e0e0e0;
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.15);
        min-width: 220px;
        z-index: 2000;
        overflow: hidden;
        animation: dropdownSlide 0.2s ease-out;
    }

    @keyframes dropdownSlide {
        from {
            opacity: 0;
            transform: translateY(-10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }

    .user-dropdown a {
        display: flex;
        align-items: center;
        padding: 0.75rem 1rem;
        color: #333;
        text-decoration: none;
        transition: all 0.2s ease;
        font-size: 0.9rem;
        gap: 0.75rem;
    }

    .user-dropdown a:hover {
        background: #f8f9fa;
        color: #007bff;
        padding-left: 1.25rem;
    }

    .user-dropdown hr {
        margin: 0;
        border: none;
        border-top: 1px solid #f0f0f0;
    }

    /* ログイン・新規登録ボタン */
    .login-btn, .register-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        text-decoration: none;
        padding: 0.5rem 1rem;
        border-radius: 25px;
        transition: all 0.3s ease;
        font-weight: 500;
        font-size: 0.9rem;
        white-space: nowrap;
        min-height: 40px;
        border: 2px solid transparent;
    }

    .login-btn {
        color: #333;
        background: #f8f9fa;
        border-color: #e0e0e0;
    }

    .login-btn:hover {
        background: white;
        color: #007bff;
        border-color: #007bff;
        transform: translateY(-1px);
    }

    .register-btn {
        background: #007bff;
        color: white;
        margin-left: 0.5rem;
    }

    .register-btn:hover {
        background: #0056b3;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0,123,255,0.3);
    }

    /* 通知メッセージ */
    .auth-message {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 10000;
        padding: 1rem 1.5rem;
        border-radius: 12px;
        color: white;
        font-weight: 500;
        display: flex;
        align-items: center;
        gap: 1rem;
        animation: slideIn 0.3s ease;
        box-shadow: 0 5px 20px rgba(0,0,0,0.2);
        max-width: 400px;
    }

    .auth-message.success {
        background: #28a745;
    }

    .auth-message.error {
        background: #dc3545;
    }

    .auth-message.warning {
        background: #ffc107;
        color: #333;
    }

    .auth-message.info {
        background: #007bff;
    }

    .auth-message button {
        background: none;
        border: none;
        color: inherit;
        font-size: 1.2rem;
        cursor: pointer;
        padding: 0;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        transition: background-color 0.2s ease;
    }

    .auth-message button:hover {
        background: rgba(255,255,255,0.2);
    }

    /* レスポンシブデザイン */
    @media (max-width: 968px) {
        .user-name {
            max-width: 80px;
        }
        
        .login-btn, .register-btn {
            padding: 0.4rem 0.8rem;
            font-size: 0.85rem;
        }
    }

    @media (max-width: 768px) {
        .auth-section {
            gap: 0.25rem;
        }
        
        .user-name {
            display: none;
        }
        
        .user-btn {
            padding: 0.4rem 0.8rem;
            min-height: 36px;
        }
        
        .user-dropdown {
            right: -50px;
            min-width: 200px;
        }
        
        .login-btn, .register-btn {
            padding: 0.4rem 0.7rem;
            font-size: 0.8rem;
            min-height: 36px;
        }
        
        .register-btn {
            margin-left: 0.25rem;
        }
    }

    @media (max-width: 600px) {
        .auth-section {
            flex-direction: column;
            gap: 0.5rem;
            align-items: stretch;
        }
        
        .login-btn, .register-btn {
            text-align: center;
            flex: 1;
            margin: 0;
        }
        
        .register-btn {
            margin-top: 0.25rem;
        }
    }

    @media (max-width: 480px) {
        .user-dropdown {
            right: -80px;
            min-width: 180px;
        }
        
        .auth-message {
            right: 10px;
            left: 10px;
            max-width: none;
        }
    }

    /* ナビゲーション全体の調整 */
    .nav-container {
        position: relative;
    }

    /* ロゴスタイルの調整 */
    .logo {
        font-size: 1.5rem;
        font-weight: bold;
        color: #007bff;
        text-decoration: none;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        white-space: nowrap;
        flex-shrink: 0;
        transition: all 0.3s ease;
    }

    .logo:hover {
        color: #0056b3;
        transform: scale(1.05);
    }

    /* ロゴアイコンのサイズ調整 */
    .logo::before {
        content: '🎮';
        font-size: 1.3rem;
        margin-right: 0.25rem;
    }

    /* ナビゲーションメニューの文字サイズ調整 */
    .nav-menu {
        display: flex;
        list-style: none;
        gap: 1.5rem;
        flex-wrap: nowrap;
        align-items: center;
    }

    .nav-item a {
        text-decoration: none;
        color: #333;
        font-weight: 500;
        transition: color 0.3s ease;
        font-size: 0.9rem;
        white-space: nowrap;
        padding: 0.5rem 0.75rem;
        border-radius: 8px;
    }

    .nav-item a:hover {
        color: #007bff;
        background: #f8f9fa;
    }

    .nav-item a.active {
        color: #007bff;
        background: #e3f2fd;
        font-weight: 600;
    }

    /* 画面サイズに応じた調整 */
    @media (max-width: 1200px) {
        .logo {
            font-size: 1.4rem;
        }
        
        .logo::before {
            font-size: 1.2rem;
        }
        
        .nav-menu {
            gap: 1.2rem;
        }
        
        .nav-item a {
            font-size: 0.85rem;
            padding: 0.4rem 0.6rem;
        }
    }

    @media (max-width: 1024px) {
        .logo {
            font-size: 1.3rem;
        }
        
        .logo::before {
            font-size: 1.1rem;
        }
        
        .nav-menu {
            gap: 1rem;
        }
        
        .nav-item a {
            font-size: 0.8rem;
            padding: 0.3rem 0.5rem;
        }
    }

    @media (max-width: 900px) {
        .logo {
            font-size: 1.2rem;
        }
        
        .logo::before {
            font-size: 1rem;
        }
        
        .nav-menu {
            gap: 0.8rem;
        }
        
        .nav-item a {
            font-size: 0.75rem;
            padding: 0.25rem 0.4rem;
        }
    }

    @media (max-width: 768px) {
        .logo {
            font-size: 1.1rem;
        }
        
        .logo::before {
            font-size: 0.9rem;
        }
        
        .nav-container {
            flex-direction: column;
            gap: 1rem;
            padding: 1rem;
        }

        .nav-menu {
            flex-wrap: wrap;
            justify-content: center;
            gap: 1rem;
            order: 1;
        }

        .nav-actions {
            flex-direction: row;
            flex-wrap: wrap;
            gap: 0.75rem;
            width: 100%;
            justify-content: center;
            order: 2;
        }
        
        .search-box {
            flex: 1;
            min-width: 200px;
            max-width: 300px;
            order: 1;
        }
        
        .auth-section {
            order: 2;
            flex-shrink: 0;
        }
        
        .cart-btn {
            order: 3;
            flex-shrink: 0;
        }
    }

    @media (max-width: 600px) {
        .nav-actions {
            flex-direction: column;
            align-items: stretch;
        }
        
        .search-box {
            order: 1;
            width: 100%;
            max-width: none;
        }
        
        .auth-section {
            order: 2;
            justify-content: center;
        }
        
        .cart-btn {
            order: 3;
            align-self: center;
            min-width: 150px;
        }
    }
`;

document.head.appendChild(authStyles);

// グローバル認証システムインスタンス
const authSystem = new AuthSystem();
