package local.atlas;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.*;
import androidx.activity.ComponentActivity;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.camera.core.*;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.view.PreviewView;
import androidx.core.content.ContextCompat;
import java.util.concurrent.*;

public final class ScanActivity extends ComponentActivity {
    private final ExecutorService decoder = Executors.newSingleThreadExecutor();
    private PreviewView view;
    private ProcessCameraProvider provider;
    private final ActivityResultLauncher<String> permission = registerForActivityResult(
        new ActivityResultContracts.RequestPermission(), allowed -> {
            if (allowed) startCamera();
            else finishScan(null,"Нет доступа к камере. Разрешите его в настройках или выберите изображение QR-кода.");
        });

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setBackgroundColor(0xff102229);

        view = new PreviewView(this);
        view.setImplementationMode(PreviewView.ImplementationMode.COMPATIBLE);
        layout.addView(view,new LinearLayout.LayoutParams(-1,0,1));
        TextView hint = new TextView(this);
        boolean english=getIntent().getBooleanExtra("english",false);
        hint.setText(english ? "Point the camera at the DBI QR code on Switch" : getIntent().getBooleanExtra("switch",false) ? "Наведите камеру на QR-код DBI на Switch" : "Наведите камеру на QR-код атласа на ПК");
        hint.setTextColor(0xff82f7d6);
        hint.setGravity(Gravity.CENTER);
        hint.setTextSize(17);
        hint.setPadding(24,30,24,30);
        layout.addView(hint);
        Button cancel = new Button(this);
        cancel.setText(english ? "Cancel" : "Отмена");
        cancel.setOnClickListener(v -> finish());
        layout.addView(cancel);
        SafeArea.install(this, layout);
        if (checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)
            startCamera();
        else permission.launch(Manifest.permission.CAMERA);
    }

    private void startCamera() {
        try {
            var future = ProcessCameraProvider.getInstance(this);
            future.addListener(() -> {
                if (isFinishing() || isDestroyed()) return;
                try {
                    provider = future.get();
                    Preview preview = new Preview.Builder().build();
                    preview.setSurfaceProvider(view.getSurfaceProvider());
                    ImageAnalysis analysis = new ImageAnalysis.Builder()
                        .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST).build();
                    analysis.setAnalyzer(decoder, this::read);
                    CameraSelector lens = provider.hasCamera(CameraSelector.DEFAULT_BACK_CAMERA)
                        ? CameraSelector.DEFAULT_BACK_CAMERA : CameraSelector.DEFAULT_FRONT_CAMERA;
                    Camera camera = provider.bindToLifecycle(this,lens,preview,analysis);
                    camera.getCameraInfo().getCameraState().observe(this, s -> {
                        if (s.getError()!=null) unavailable();
                    });
                } catch (Exception e) { unavailable(); }
            },ContextCompat.getMainExecutor(this));
        } catch (RuntimeException e) { unavailable(); }
    }

    private void read(ImageProxy frame) {
        try {
            ImageProxy.PlaneProxy y = frame.getPlanes()[0];
            String text = Qr.camera(y.getBuffer(),frame.getWidth(),frame.getHeight(),y.getRowStride());
            if (text!=null) runOnUiThread(() -> finishScan(text,null));
        } catch (RuntimeException e) {
            runOnUiThread(this::unavailable);
        } finally { frame.close(); }
    }

    private void unavailable() {
        finishScan(null,"Камера недоступна. Закройте другие приложения камеры или выберите изображение QR-кода.");
    }

    private void finishScan(String qr,String error) {
        if (isFinishing() || isDestroyed()) return;
        setResult(qr==null ? RESULT_CANCELED : RESULT_OK,
            new Intent().putExtra("qr",qr).putExtra("error",error));
        finish();
    }

    @Override protected void onDestroy() {
        if (provider!=null) provider.unbindAll();
        decoder.shutdown();
        super.onDestroy();
    }
}

