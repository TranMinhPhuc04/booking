<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use chillerlan\QRCode\{QRCode, QROptions};

class QrCodeController extends Controller
{
    public function generate(Request $request)
    {
        $url = trim($request->query('url'));
        if (!$url) {
            return response()->json(['error' => 'Missing url parameter'], 400);
        }

        // Dọn buffer nếu có
        if (ob_get_level()) {
            ob_end_clean();
        }

        // Cấu hình QR
        $options = new QROptions([
            'version'    => 5,
            'outputType' => QRCode::OUTPUT_MARKUP_SVG,
            'eccLevel'   => QRCode::ECC_L,
            'scale'      => 6,
            'margin'     => 2,
            'svgOpacity' => 0,
        ]);

        $svg = (new QRCode($options))->render($url);

        // Trả về SVG kèm headers tùy chỉnh
        return response($svg, 200, [
            'Content-Type'        => 'image/svg+xml; charset=UTF-8',
            // Cache 10 năm (315360000 giây) và immutable
            'Cache-Control'       => 'public, max-age='.(10 * 365 * 24 * 3600).', immutable',
            'Content-Disposition' => 'inline; filename="qrcode.svg"',
            'Client-App'          => 'booking-fe',
            'X-Tenant-Id'         => '7',
        ]);
    }
}
