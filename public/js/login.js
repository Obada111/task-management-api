(function () {
    var form = document.getElementById("login-form");
    var message = document.getElementById("login-message");
    var submitButton = document.getElementById("login-submit");

    if (!form || !message || !submitButton) {
        return;
    }

    var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var PASSWORD_MIN_LENGTH = 8;
    var PASSWORD_MAX_BYTES = 72;
    var nextPath = form.getAttribute("data-next") || "/tasks";

    if (
        nextPath.charAt(0) !== "/" ||
        nextPath.charAt(1) === "/" ||
        nextPath.indexOf("\\") !== -1 ||
        (nextPath !== "/tasks" && nextPath.indexOf("/tasks?") !== 0 && nextPath.indexOf("/tasks/") !== 0)
    ) {
        nextPath = "/tasks";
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
        submitButton.textContent = isSubmitting ? "Signing in\u2026" : "Sign in";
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

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        clearMessage();

        var email = form.email.value.trim();
        var password = form.password.value;

        if (!email || !password) {
            showMessage("Email and password are required.", "error");
            return;
        }

        if (!isValidEmail(email)) {
            showMessage("Enter a valid email address.", "error");
            form.email.focus();
            return;
        }

        if (password.length < PASSWORD_MIN_LENGTH) {
            showMessage("Password must be at least 8 characters.", "error");
            form.password.focus();
            return;
        }

        if (getPasswordByteLength(password) > PASSWORD_MAX_BYTES) {
            showMessage("Password must be at most 72 bytes. Try a shorter password.", "error");
            form.password.focus();
            return;
        }

        setSubmitting(true);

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

            var data = await response.json().catch(function () {
                return {};
            });

            if (response.status === 429) {
                showRateLimitMessage(response);
                setSubmitting(false);
                return;
            }

            if (!response.ok) {
                showMessage(
                    data.message || "Unable to sign in. Please try again.",
                    "error"
                );
                setSubmitting(false);
                return;
            }

            var sessionResponse = await fetch("/api/auth/me", {
                credentials: "same-origin"
            });

            if (!sessionResponse.ok) {
                showMessage(
                    "Signed in, but the browser did not keep the session cookie. Check that cookies are enabled and try again.",
                    "error"
                );
                setSubmitting(false);
                return;
            }

            showMessage("Signed in successfully.", "success");

            window.location.replace(nextPath);
        } catch (error) {
            showMessage("Unable to reach the server. Please try again.", "error");
            setSubmitting(false);
        }
    });
})();
