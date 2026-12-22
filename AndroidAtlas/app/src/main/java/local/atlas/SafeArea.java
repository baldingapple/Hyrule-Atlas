package local.atlas;

import android.app.Activity;
import android.view.View;
import android.widget.FrameLayout;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

final class SafeArea {
    static void install(Activity activity, View content) {
        WindowCompat.setDecorFitsSystemWindows(activity.getWindow(), false);
        // WebView lays out the page inside its actual bounds, ignoring its own padding.
        FrameLayout root = new FrameLayout(activity);
        root.setBackgroundColor(0xff101e23);
        root.addView(content, new FrameLayout.LayoutParams(-1, -1));
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, window) -> {
            if (activity instanceof MainActivity && ((MainActivity) activity).isFullMap()) {
                view.setPadding(0,0,0,0);
                return WindowInsetsCompat.CONSUMED;
            }
            Insets safe = window.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            int keyboard = window.getInsets(WindowInsetsCompat.Type.ime()).bottom;
            view.setPadding(safe.left, safe.top, safe.right, Math.max(safe.bottom, keyboard));
            return WindowInsetsCompat.CONSUMED;
        });
        activity.setContentView(root);
        ViewCompat.requestApplyInsets(root);
    }
}


