<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Events\UserEvent;

/**
 * @OA\Tag(
 *     name="Home",
 *     description="Home API endpoints"
 * )
 */
class HomeController extends Controller
{
    /**
     * @OA\Get(
     *     path="/home",
     *     tags={"Home"},
     *     summary="Get home data",
     *     description="Returns a welcome message from the home API.",
     *     @OA\Response(
     *         response=200,
     *         description="Successful operation",
     *         @OA\JsonContent(
     *             type="object",
     *             @OA\Property(property="message", type="string", example="Welcome to the Home API")
     *         )
     *     )
     * )
     */
    public function index()
    {
        return response()->json(['message' => 'Welcome to the Home API']);
    }
    public function sendNotification(Request $request)
    {
        $payload = $request->validate([
            'title' => 'required|string',
            'message' => 'required|string',
        ]);

        event(new UserEvent($payload));

        return response()->json(['status' => 'Đã phát event']);
    }

}
