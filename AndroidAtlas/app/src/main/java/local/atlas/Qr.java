package local.atlas;

import com.google.zxing.*;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;
import java.nio.ByteBuffer;
import java.util.Collections;

final class Qr {
    static String camera(ByteBuffer buffer, int width, int height, int stride) {
        byte[] pixels = new byte[width * height];
        int start = buffer.position();
        for (int y=0; y<height; y++) {
            buffer.position(start + y*stride);
            buffer.get(pixels, y*width, width);
        }
        return read(new PlanarYUVLuminanceSource(pixels,width,height,0,0,width,height,false));
    }

    static String image(int[] pixels,int width,int height) {
        return read(new RGBLuminanceSource(width,height,pixels));
    }

    private static String read(LuminanceSource source) {
        String text = decode(source);
        // DBI displays light modules on a blue screen. Invert before local thresholding.
        return text != null ? text : decode(source.invert());
    }

    private static String decode(LuminanceSource source) {
        try {
            BinaryBitmap bitmap = new BinaryBitmap(new HybridBinarizer(source));
            return new QRCodeReader().decode(bitmap,Collections.singletonMap(DecodeHintType.TRY_HARDER,true)).getText();
        } catch (ReaderException e) { return null; }
    }
}
