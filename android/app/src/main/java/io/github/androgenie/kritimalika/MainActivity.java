package io.github.androgenie.kritimalika;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // The app is dark, so keep the system bar icons light even when the phone is in light mode.
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));
        keepPageBelowStatusBar();
    }

    // The web page pads for the bottom inset only, so the top one is handled here.
    // The side and bottom insets are passed on to Capacitor's WebView unchanged.
    private void keepPageBelowStatusBar() {
        View content = findViewById(android.R.id.content);
        content.setBackgroundColor(getColor(R.color.status_bar_strip));
        int types = WindowInsetsCompat.Type.statusBars() | WindowInsetsCompat.Type.displayCutout();
        ViewCompat.setOnApplyWindowInsetsListener(content, (view, insets) -> {
            Insets top = insets.getInsets(types);
            view.setPadding(0, top.top, 0, 0);
            return new WindowInsetsCompat.Builder(insets)
                .setInsets(WindowInsetsCompat.Type.statusBars(), Insets.NONE)
                .setInsets(WindowInsetsCompat.Type.displayCutout(), withoutTop(insets.getInsets(WindowInsetsCompat.Type.displayCutout())))
                .build();
        });
    }

    private static Insets withoutTop(Insets i) {
        return Insets.of(i.left, 0, i.right, i.bottom);
    }
}
