<?php

namespace App\Http\Controllers\Api\MemberRule;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
 // 👉 Đổi đúng namespace của service

use Eds\EdsPackage\Services\BookingService;
class MemberRuleController extends Controller
{
    protected $BookingService;

    public function __construct(BookingService $BookingService)
    {
        $this->BookingService = $BookingService;
    }

    public function index(Request $request)
    {
        $MemberRules = $this->BookingService->getAllMemberRules($request);
        return response()->json($MemberRules);
    }

    public function show(string $id)
    {
        $MemberRule = $this->BookingService->showMemberRule($id);

        if (isset($MemberRule['error'])) {
            return response()->json(['error' => 'MemberRule not found'], 404);
        }

        return response()->json($MemberRule);
    }

    public function store(Request $request)
    {
        try {
            $MemberRule = $this->BookingService->storeMemberRules($request->all());
            return response()->json($MemberRule, 201);
        } catch (\Throwable $th) {
            Log::error("Error creating MemberRule: " . $th->getMessage());

            return response()->json([
                'error' => $th->getMessage(),
                'file' => $th->getFile(),
                'line' => $th->getLine(),
                'trace' => $th->getTraceAsString(),
            ], 500);
        }
    }

    public function update(Request $request, string $id)
    {
        $MemberRule = $this->BookingService->updateMemberRule($request->all(), $id);

        if (isset($MemberRule['error'])) {
            return response()->json(['error' => 'Failed to update MemberRule'], 400);
        }

        return response()->json($MemberRule);
    }

    public function destroy(string $id)
    {
        $MemberRule = $this->BookingService->deleteMemberRule($id);

        if (isset($MemberRule['error'])) {
            return response()->json(['error' => 'Failed to delete MemberRule'], 400);
        }

        return response()->json(['message' => 'MemberRule deleted successfully'], 200);
    }
}
