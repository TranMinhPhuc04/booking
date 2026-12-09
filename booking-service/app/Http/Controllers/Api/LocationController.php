<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Location;
use Illuminate\Support\Str;

/**
 * @OA\Tag(
 *     name="Locations",
 *     description="Manage Locations"
 * )
 */
/**
 * @OA\Schema(
 *     schema="Location",
 *     type="object",
 *     title="Location",
 *     required={"id", "name", "address", "contact", "business_hours", "status", "user_id"},
 *     @OA\Property(
 *         property="id",
 *         type="integer",
 *         description="Location ID",
 *         example=1
 *     ),
 *     @OA\Property(
 *         property="name",
 *         type="string",
 *         description="Name of the location",
 *         example="Main Office"
 *     ),
 *     @OA\Property(
 *         property="address",
 *         type="string",
 *         description="Address of the location",
 *         example="123 Main Street, Springfield, USA"
 *     ),
 *     @OA\Property(
 *         property="contact",
 *         type="array",
 *         @OA\Items(type="string"),
 *         description="Contact information",
 *         example={"123-456-7890", "email@example.com"}
 *     ),
 *     @OA\Property(
 *         property="business_hours",
 *         type="array",
 *         @OA\Items(type="string"),
 *         description="Business hours",
 *         example={"Mon-Fri: 9:00 AM - 5:00 PM", "Sat: 10:00 AM - 2:00 PM"}
 *     ),
 *     @OA\Property(
 *         property="status",
 *         type="string",
 *         description="Status of the location",
 *         example="ACTIVE",
 *         enum={"ACTIVE", "INACTIVE"}
 *     ),
 *     @OA\Property(
 *         property="user_id",
 *         type="integer",
 *         description="User ID associated with the location",
 *         example=1
 *     ),
 *     @OA\Property(
 *         property="created_at",
 *         type="string",
 *         format="date-time",
 *         description="Creation timestamp",
 *         example="2025-01-13T12:34:56Z"
 *     ),
 *     @OA\Property(
 *         property="updated_at",
 *         type="string",
 *         format="date-time",
 *         description="Last update timestamp",
 *         example="2025-01-14T12:34:56Z"
 *     )
 * )
 */

class LocationController extends Controller
{
    /**
     * @OA\Get(
     *     path="/locations",
     *     tags={"Locations"},
     *     summary="Get all locations",
     *     @OA\Response(
     *         response=200,
     *         description="List of all locations",
     *         @OA\JsonContent(type="array", @OA\Items(ref="#/components/schemas/Location"))
     *     )
     * )
     */
    public function index(Request $request)
    {
        $locations = Location::all();
        return response()->json($locations);
    }

    /**
     * @OA\Post(
     *     path="/locations",
     *     tags={"Locations"},
     *     summary="Create a new location",
     *     @OA\RequestBody(
     *         required=true,
     *         @OA\JsonContent(ref="#/components/schemas/Location")
     *     ),
     *     @OA\Response(
     *         response=201,
     *         description="Location created",
     *         @OA\JsonContent(ref="#/components/schemas/Location")
     *     )
     * )
     */


    public function store(Request $request)
    {
        // Validate the incoming request data
        $data = $request->validate([
            'id' => 'string',
            'name' => 'required|string',
            'address' => 'required|string',
            'contact' => 'required|array',
            'business_hours' => 'required|array',
            'user_id' => 'required',
            'status' => 'required|in:ACTIVE,INACTIVE',
        ]);

        // Add a generated UUID to the data array
        $data['id'] = Str::uuid();

        // // Create the location record
        $location = Location::create($data);

        // Return the created resource as JSON with a 201 status code
        return response()->json($location, 201);
    }

    /**
     * @OA\Get(
     *     path="/locations/{id}",
     *     tags={"Locations"},
     *     summary="Get location by ID",
     *     @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="string")),
     *     @OA\Response(
     *         response=200,
     *         description="Location details",
     *         @OA\JsonContent(ref="#/components/schemas/Location")
     *     ),
     *     @OA\Response(
     *         response=404,
     *         description="Location not found"
     *     )
     * )
     */
    public function show($id)
    {
        $location = Location::findOrFail($id);
        return response()->json($location, 201);
    }

    /**
     * @OA\Put(
     *     path="/locations/{id}",
     *     tags={"Locations"},
     *     summary="Update location",
     *     @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="string")),
     *     @OA\RequestBody(
     *         required=true,
     *         @OA\JsonContent(ref="#/components/schemas/Location")
     *     ),
     *     @OA\Response(
     *         response=200,
     *         description="Location updated",
     *         @OA\JsonContent(ref="#/components/schemas/Location")
     *     )
     * )
     */
    public function update(Request $request, $id)
    {
        $location = Location::findOrFail($id);

        $data = $request->validate([
            'name' => 'string',
            'address' => 'string',
            'contact' => 'array',
            'business_hours' => 'array',
            'status' => 'string|in:ACTIVE,INACTIVE',
        ]);

        $location->update($data);
        return response()->json($location);
    }

    /**
     * @OA\Delete(
     *     path="/locations/{id}",
     *     tags={"Locations"},
     *     summary="Delete location",
     *     @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="string")),
     *     @OA\Response(
     *         response=200,
     *         description="Location deleted",
     *         @OA\JsonContent(type="object", @OA\Property(property="message", type="string", example="Location deleted successfully"))
     *     )
     * )
     */
    public function destroy($id)
    {
        $location = Location::findOrFail($id);
        $location->delete();
        return response()->json(['message' => 'Location deleted successfully']);
    }
}
