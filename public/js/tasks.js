(function () {
    var forms = document.querySelectorAll(
        'main > form[action="/tasks"], main > form[action$="/edit"]'
    );

    function setup(form) {
        var button = form.querySelector('button[type="submit"]');

        if (!button) {
            return;
        }

        var originalLabel = button.textContent;
        var pendingLabel = form.getAttribute("action") === "/tasks"
            ? "Creating task\u2026"
            : "Saving changes\u2026";

        form.addEventListener("submit", function () {
            button.disabled = true;
            button.textContent = pendingLabel;
        });

        window.addEventListener("pageshow", function () {
            button.disabled = false;
            button.textContent = originalLabel;
        });
    }

    for (var i = 0; i < forms.length; i++) {
        setup(forms[i]);
    }

    var deleteForms = document.querySelectorAll('main form[action$="/delete"]');

    function setupDelete(form) {
        var button = form.querySelector('button[type="submit"]');

        if (!button) {
            return;
        }

        var originalLabel = button.textContent;

        form.addEventListener("submit", function (event) {
            if (!window.confirm("Delete this task?")) {
                event.preventDefault();
                return;
            }

            button.disabled = true;
            button.textContent = "Deleting\u2026";
        });

        window.addEventListener("pageshow", function () {
            button.disabled = false;
            button.textContent = originalLabel;
        });
    }

    for (var j = 0; j < deleteForms.length; j++) {
        setupDelete(deleteForms[j]);
    }
})();
