import { apiRequest } from '../api';

export default () => ({
    email: '',
    password: '',
    showPwd: false,
    loading: false,
    error: '',

    async submit() {
        this.error = '';
        this.loading = true;
        try {
            const data = await apiRequest('POST', '/auth/login', {
                email: this.email,
                password: this.password,
            });

            this.$store.auth.setToken(data.token);

            // Fetch user info immediately
            const user = await apiRequest('POST', '/auth/me', { with: ['name', 'email'] });
            this.$store.auth.setUser(user);

            window.location.hash = '#/customers';
        } catch (e) {
            this.error = e.message || 'Invalid credentials.';
        } finally {
            this.loading = false;
        }
    },
});
