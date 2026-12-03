(function () {
    var form = document.getElementById("register-form");
    var message = document.getElementById("register-message");
    var submitButton = document.getElementById("register-submit");
    var nameInput = document.getElementById("register-name");
    var emailInput = document.getElementById("register-email");
    var passwordInput = document.getElementById("register-password");

    if (!form || !message || !submitButton || !nameInput || !emailInput || !passwordInput) {
        return;
    }

    var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var PASSWORD_MIN_LENGTH = 8;
    var PASSWORD_MAX_BYTES = 72;
    var nextPath = form.getAttribute("data-next") || "";

    if (
        nextPath &&
        (
            nextPath.charAt(0) !== "/" ||
            nextPath.charAt(1) === "/" ||
            nextPath.indexOf("\\") !== -1 ||
            nextPath.indexOf("..") !== -1 ||
            (nextPath !== "/tasks" && nextPath.indexOf("/tasks?") !== 0 && nextPath.indexOf("/tasks/") !== 0)
        )
    ) {
        nextPath = "";
    }

    function showMessage(text, type) {
        message.textContent = text;
        message.className = "auth-message is-visible auth-message--" + type;
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "auth-message";
    }

    function setSubmitting(isSubmitting) {
        submitButton.disabled = isSubmitting;
        submitButton.textContent = isSubmitting ? "Creating account\u2026" : "Create account";
    }

    function getPasswordByteLength(value) {
        if (typeof TextEncoder !== "undefined") {
            return new TextEncoder().encode(value).length;
        }

        return value.length;
    }

    function isValidEmail(value) {
        return value.length <= 255 && EMAIL_PATTERN.test(value);
    }

    function getRetryAfterSeconds(response) {
        var value = Number(response.headers.get("Retry-After"));

        return Number.isFinite(value) && value > 0 ? value : 0;
    }

    function showRateLimitMessage(response) {
        var seconds = getRetryAfterSeconds(response);

        if (seconds > 0) {
            var minutes = Math.max(1, Math.ceil(seconds / 60));
            showMessage(
                "Too many attempts. Please try again in about " + minutes +
                (minutes === 1 ? " minute." : " minutes."),
                "error"
            );
            return;
        }

        showMessage("Too many attempts. Please wait a moment and try again.", "error");
    }

    async function signIn(email, password) {
        try {
            var response = await fetch("/api/auth/login", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            if (!response.ok) {
                return false;
            }

            var sessionResponse = await fetch("/api/auth/me", {
                credentials: "same-origin"
            });

            return sessionResponse.ok;
        } catch (error) {
            return false;
        }
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        clearMessage();

        var name = nameInput.value.trim();
        var email = emailInput.value.trim();
        var password = passwordInput.value;

        if (!name || !email || !password) {
            showMessage("Name, email, and password are required.", "error");
            return;
        }

        if (!isValidEmail(email)) {
            showMessage("Enter a valid email address.", "error");
            emailInput.focus();
            return;
        }

        if (password.length < PASSWORD_MIN_LENGTH) {
            showMessage("Password must be at least 8 characters.", "error");
            passwordInput.focus();
            return;
        }

        if (getPasswordByteLength(password) > PASSWORD_MAX_BYTES) {
            showMessage("Password must be at most 72 bytes. Try a shorter password.", "error");
            passwordInput.focus();
            return;
        }

        setSubmitting(true);

        try {
            var response = await fetch("/api/auth/register", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: name,
                    email: email,
                    password: password
                })
            });

            var data = await response.json().catch(function () {
                return {};
            });

            if (response.status === 201) {
                var registeredEmail = data && data.user && typeof data.user.email === "string"
                    ? data.user.email
                    : email;

                showMessage("Account created. Signing you in\u2026", "success");
                submitButton.textContent = "Signing in\u2026";

                if (await signIn(email, password)) {
                    window.location.replace(nextPath || "/tasks");
                    return;
                }

                var loginUrl = "/login?registered=1&email=" + encodeURIComponent(registeredEmail);

                if (nextPath) {
                    loginUrl += "&next=" + encodeURIComponent(nextPath);
                }

                window.location.replace(loginUrl);
                return;
            }

            if (response.status === 429) {
                showRateLimitMessage(response);
                setSubmitting(false);
                return;
            }

            if (response.status === 409) {
                showMessage(
                    data.message || "That email is already registered.",
                    "error"
                );
                setSubmitting(false);
                return;
            }

            if (response.status === 400) {
                showMessage(
                    data.message || "Please check the form and try again.",
                    "error"
                );
                setSubmitting(false);
                return;
            }

            showMessage(
                data.message || "Unable to create the account. Please try again.",
                "error"
            );
            setSubmitting(false);
        } catch (error) {
            showMessage("Unable to reach the server. Please try again.", "error");
            setSubmitting(false);
        }
    });
})();
