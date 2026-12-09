<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class DistanceController extends Controller
{
    /**
     * Calculate distance between two points A and B
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function calculateDistance(Request $request)
    {
        // Validate input
        $validator = Validator::make($request->all(), [
            'point_a' => 'required|array',
            'point_a.latitude' => 'required|numeric|between:-90,90',
            'point_a.longitude' => 'required|numeric|between:-180,180',
            'point_b' => 'required|array', 
            'point_b.latitude' => 'required|numeric|between:-90,90',
            'point_b.longitude' => 'required|numeric|between:-180,180',
            'unit' => 'sometimes|string|in:km,m,miles',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid input data',
                'errors' => $validator->errors()
            ], 400);
        }

        $pointA = $request->input('point_a');
        $pointB = $request->input('point_b');
        $unit = $request->input('unit', 'km'); // Default to km

        // Calculate distance using Haversine formula
        $distance = $this->haversineDistance(
            $pointA['latitude'],
            $pointA['longitude'],
            $pointB['latitude'], 
            $pointB['longitude'],
            $unit
        );

        return response()->json([
            'success' => true,
            'data' => [
                'point_a' => [
                    'latitude' => $pointA['latitude'],
                    'longitude' => $pointA['longitude']
                ],
                'point_b' => [
                    'latitude' => $pointB['latitude'],
                    'longitude' => $pointB['longitude']
                ],
                'distance' => round($distance, 2),
                'unit' => $unit,
                'distance_in_meters' => $unit === 'km' ? round($distance * 1000, 2) : ($unit === 'm' ? round($distance, 2) : round($distance * 1609.34, 2)),
                'distance_in_km' => $unit === 'km' ? round($distance, 2) : ($unit === 'm' ? round($distance / 1000, 2) : round($distance * 1.60934, 2))
            ],
            'message' => "Distance from point A to point B is {$distance} {$unit}"
        ], 200);
    }

    /**
     * Calculate distance using Haversine formula
     * 
     * @param float $lat1 Latitude của điểm A
     * @param float $lon1 Longitude của điểm A  
     * @param float $lat2 Latitude của điểm B
     * @param float $lon2 Longitude của điểm B
     * @param string $unit Unit of measurement (km, m, miles)
     * @return float
     */
    private function haversineDistance($lat1, $lon1, $lat2, $lon2, $unit = 'km')
    {
        // Earth radius in different units
        $earthRadius = [
            'km' => 6371,
            'm' => 6371000,
            'miles' => 3959
        ];

        // Convert degrees to radians
        $lat1 = deg2rad($lat1);
        $lon1 = deg2rad($lon1);
        $lat2 = deg2rad($lat2);
        $lon2 = deg2rad($lon2);

        // Calculate differences
        $dlat = $lat2 - $lat1;
        $dlon = $lon2 - $lon1;

        // Haversine formula
        $a = sin($dlat/2) * sin($dlat/2) + cos($lat1) * cos($lat2) * sin($dlon/2) * sin($dlon/2);
        $c = 2 * atan2(sqrt($a), sqrt(1-$a));
        $distance = $earthRadius[$unit] * $c;

        return $distance;
    }

    /**
     * Simplified API - only requires 4 parameters
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function calculateSimple(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'lat_a' => 'required|numeric|between:-90,90',
            'lon_a' => 'required|numeric|between:-180,180',
            'lat_b' => 'required|numeric|between:-90,90',
            'lon_b' => 'required|numeric|between:-180,180',
            'unit' => 'sometimes|string|in:km,m,miles',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid input data',
                'errors' => $validator->errors()
            ], 400);
        }

        $latA = $request->input('lat_a');
        $lonA = $request->input('lon_a');
        $latB = $request->input('lat_b');
        $lonB = $request->input('lon_b');
        $unit = $request->input('unit', 'km');

        $distance = $this->haversineDistance($latA, $lonA, $latB, $lonB, $unit);

        return response()->json([
            'success' => true,
            'distance' => round($distance, 2),
            'unit' => $unit,
            'distance_meters' => round($distance * ($unit === 'km' ? 1000 : ($unit === 'm' ? 1 : 1609.34)), 2),
            'distance_km' => round($distance / ($unit === 'km' ? 1 : ($unit === 'm' ? 1000 : 1.60934)), 2),
            'message' => "Distance: {$distance} {$unit}"
        ], 200);
    }
}
