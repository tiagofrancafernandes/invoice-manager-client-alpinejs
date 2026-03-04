export default (Alpine) => {
    Alpine.store('auth', {
        user: null,
        token: Alpine.$persist(null).as('auth_token'),

        get isAuthenticated() {
            return !!this.token;
        },

        setUser(user) {
            this.user = user;
        },

        setToken(token) {
            this.token = token;
        },

        logout() {
            this.token = null;
            this.user = null;
            localStorage.removeItem('auth_token');
            window.location.hash = '#/login';
        },
    });

    Alpine.store('toasts', {
        list: [],
        _id: 0,

        add(message, type = 'info') {
            const id = ++this._id;
            this.list.push({ id, message, type });
            setTimeout(() => {
                this.list = this.list.filter((t) => t.id !== id);
            }, 3500);
        },
    });

    Alpine.store('router', {
        path: '',
        params: {},

        setRoute(path, params = {}) {
            this.path = path;
            this.params = params;
        },
    });
};
