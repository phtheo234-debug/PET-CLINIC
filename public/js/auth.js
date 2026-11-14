document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("loginForm");
    const alertBox = document.getElementById("loginAlert");
    const btnSubmit = document.getElementById("btnSubmitLogin");

    // Gắn sự kiện đăng nhập ngay để biểu mẫu luôn sử dụng được,
    // kể cả khi localStorage còn token cũ hoặc API tạm thời không phản hồi.
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        alertBox.classList.add("d-none");
        btnSubmit.disabled = true;
        btnSubmit.innerHTML =
            '<i class="fas fa-spinner fa-spin mr-1"></i> Đang xác thực...';

        const username = document.getElementById("username").value.trim();
        const mat_khau = document.getElementById("mat_khau").value;

        try {
            const res = await fetch(API_BASE_URL + "/auth/login", {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ username, mat_khau }),
            });

            const result = await res.json();
            if (!res.ok) {
                throw new Error(result.message || "Sai tên đăng nhập hoặc mật khẩu");
            }

            const payload = result.data || result;
            localStorage.setItem("access_token", payload.token);
            setWebAuthCookie(payload.token);
            localStorage.setItem("current_user", JSON.stringify({
                user_id: payload.user_id,
                username: payload.username,
                ho_ten: payload.ho_ten,
                vaitro: payload.vaitro,
                phai_doimatkhau: payload.phai_doimatkhau,
            }));

            window.location.href = payload.phai_doimatkhau
                ? "/change-password"
                : "/dashboard";
        } catch (err) {
            alertBox.textContent = err.message;
            alertBox.classList.remove("d-none");
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML =
                '<i class="fas fa-sign-in-alt mr-1"></i> Đăng nhập hệ thống';
        }
    });

    // Không tin token chỉ vì nó còn nằm trong localStorage.
    // Chỉ chuyển trang sau khi API xác nhận token vẫn hợp lệ.
    const token = getToken();
    if (!token) return;

    setWebAuthCookie(token);

    fetch(API_BASE_URL + "/users/me", {
        method: "GET",
        headers: {
            Accept: "application/json",
            Authorization: "Bearer " + token,
        },
    })
        .then(async (res) => {
            if (res.status === 401) {
                // Token hết hạn/không hợp lệ: xóa cả localStorage và cookie,
                // giữ nguyên trang đăng nhập để người dùng nhập tài khoản mới.
                localStorage.removeItem("access_token");
                localStorage.removeItem("current_user");
                clearWebAuthCookie();
                return;
            }

            // Lỗi máy chủ hoặc lỗi mạng không được phép tạo vòng lặp chuyển trang.
            if (!res.ok) return;

            const result = await res.json();
            const user = result.data || result;

            if (user && (user.username || user.user_id || user.id)) {
                localStorage.setItem("current_user", JSON.stringify(user));
            }

            window.location.href = user && user.phai_doimatkhau
                ? "/change-password"
                : "/dashboard";
        })
        .catch(() => {
            // Khi API tạm thời không truy cập được, vẫn để trang đăng nhập hiển thị.
        });
});
