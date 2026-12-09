<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Eds\EdsPackage\Services\BookingService;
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

    protected $bookingService;

    public function __construct(BookingService $bookingService)
    {
        $this->bookingService = $bookingService;
    }

    public function index()
    {

        $categories = $this->bookingService->getCategories();

        // Return a JSON response
        return $this->response($categories);
    }
    public function sendNotification(Request $request)
    {
        try {
            $payload = $request->validate([
                'title' => 'required|string',
                'message' => 'required|string',
            ]);

            event(new UserEvent($payload));

            return response()->json([
                'status' => 'Đã phát event',
                'payload' => $payload
            ]);
        } catch (\Throwable $e) {
            // 👇 Ghi log để debug nếu lỗi thực sự xảy ra
            \Log::error('Lỗi khi phát event:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'status' => 'Lỗi',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
