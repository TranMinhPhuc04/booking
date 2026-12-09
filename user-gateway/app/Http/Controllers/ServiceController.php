<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Eds\EdsPackage\Services\BookingService;
use SimpleSoftwareIO\QrCode\Facades\QrCode;

class ServiceController extends Controller
{
    public function getCate($request)
    {

        return dd($request);
    }

    public function generate(Request $request)
    {
        $url = $request->query('url');
        if (!$url) {
            return response()->json(['error' => 'Missing url parameter'], 400);
        }
        return response(QrCode::format('png')->size(300)->generate($url))
            ->header('Content-Type', 'image/png');
    }
}
