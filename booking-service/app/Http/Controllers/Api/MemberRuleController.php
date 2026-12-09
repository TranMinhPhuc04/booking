<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MemberRuleResource;
use App\Models\MemberRule;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class MemberRuleController extends Controller
{
    /**
     * GET /api/member-rules?search=
     */
    public function index(Request $request)
    {
        $tenantId = $request->header('X-Tenant-ID');
        if (!$tenantId) {
            return response()->json(['message' => 'Missing X-Tenant-ID'], 400);
        }

        $search = $request->query('search');

        // Lọc tenant và search ngay trên query builder
        $items = MemberRule::where('tenant_id', $tenantId)
            ->when($search, fn($q) => $q->where('name', 'like', "%{$search}%"))
            ->get();

        // Chỉ trả về data, không có meta/links
        return MemberRuleResource::collection($items);
    }

    /**
     * POST /api/member-rules
     */
 public function store(Request $request)
{
    try {
        $tenantId = $request->header('X-Tenant-ID');
        if (!$tenantId) {
            return response()->json(['message' => 'Missing X-Tenant-ID'], 400);
        }

        $data = $request->validate([
            'name'               => 'required|string|max:100|unique:member_rules,name,NULL,id,tenant_id,' . $tenantId,
            'points_multiplier'  => 'required|numeric|min:0',
            'upgrade_condition'  => 'required|integer|min:0',
            'expiration_date'    => 'nullable|date',
            'conversion_rate'    => 'required|numeric|min:0',
            'location_id'           => 'nullable|string|max:100',
            'brand'              => 'nullable|string|max:100',
        ]);

        $data['tenant_id'] = $tenantId;

        $memberRule = MemberRule::create($data);

        return (new MemberRuleResource($memberRule))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);

    } catch (\Exception $e) {
        return response()->json([
            'message' => 'Failed to create member rule',
            'error' => $e->getMessage(),
        ], 500);
    }
}


    /**
     * GET /api/member-rules/{member_rule}
     */
    public function show(Request $request, MemberRule $memberRule)
    {
        $this->ensureTenant($request, $memberRule);
        return new MemberRuleResource($memberRule);
    }

    /**
     * PUT/PATCH /api/member-rules/{member_rule}
     */
    public function update(Request $request, MemberRule $memberRule)
    {
        $this->ensureTenant($request, $memberRule);

        $data = $request->validate([
            'name'               => 'sometimes|required|string|max:100',
            'points_multiplier'  => 'sometimes|required|numeric|min:0',
            'upgrade_condition'  => 'sometimes|required|integer|min:0',
            'expiration_date'    => 'nullable|date',
            'conversion_rate'    => 'sometimes|required|numeric|min:0',
            'location_id'           => 'nullable|string|max:100',
            'brand'              => 'nullable|string|max:100',
        ]);

        $memberRule->update($data);

        return new MemberRuleResource($memberRule);
    }

    /**
     * DELETE /api/member-rules/{member_rule}
     */
    public function destroy(Request $request, MemberRule $memberRule)
    {
        $this->ensureTenant($request, $memberRule);

        $memberRule->delete();
        return response()->json(["message"=>"sussess deletee "],200);
    }

    /**
     * Kiểm tra tenant khớp, nếu không sẽ 404
     */
    protected function ensureTenant(Request $request, MemberRule $memberRule): void
    {
        $tenantId = $request->header('X-Tenant-ID');
        if ($memberRule->tenant_id != $tenantId) {
            abort(404);
        }
    }
}