<?php

namespace App\Helpers;

class MasterDataHelper
{
    private static $data = null;

    /**
     * Load master data from JSON file
     */
    public static function loadData()
    {
        if (self::$data === null) {
            $filePath = database_path('seeders/master_data/services_master_data.json');
            
            if (!file_exists($filePath)) {
                throw new \Exception("Master data file not found: {$filePath}");
            }
            
            $jsonContent = file_get_contents($filePath);
            self::$data = json_decode($jsonContent, true);
            
            if (json_last_error() !== JSON_ERROR_NONE) {
                throw new \Exception("Invalid JSON in master data file: " . json_last_error_msg());
            }
        }
        
        return self::$data;
    }

    /**
     * Get all business types
     */
    public static function getBusinessTypes()
    {
        $data = self::loadData();
        return $data['business_types'] ?? [];
    }

    /**
     * Get business type by ID
     */
    public static function getBusinessType($id)
    {
        $businessTypes = self::getBusinessTypes();
        
        foreach ($businessTypes as $type) {
            if ($type['id'] == $id) {
                return $type;
            }
        }
        
        return null;
    }

    /**
     * Get business type by slug
     */
    public static function getBusinessTypeBySlug($slug)
    {
        $businessTypes = self::getBusinessTypes();
        
        foreach ($businessTypes as $type) {
            if ($type['slug'] === $slug) {
                return $type;
            }
        }
        
        return null;
    }

    /**
     * Get all service groups
     */
    public static function getServiceGroups()
    {
        $data = self::loadData();
        return $data['service_groups'] ?? [];
    }

    /**
     * Get service groups by business type ID
     */
    public static function getServiceGroupsByBusinessType($businessTypeId)
    {
        $serviceGroups = self::getServiceGroups();
        $filtered = [];
        
        foreach ($serviceGroups as $group) {
            if ($group['business_type_id'] == $businessTypeId) {
                $filtered[] = $group;
            }
        }
        
        return $filtered;
    }

    /**
     * Get all services
     */
    public static function getServices()
    {
        $data = self::loadData();
        return $data['services'] ?? [];
    }

    /**
     * Get services by business type ID
     */
    public static function getServicesByBusinessType($businessTypeId)
    {
        $services = self::getServices();
        $filtered = [];
        
        foreach ($services as $service) {
            if ($service['business_type_id'] == $businessTypeId) {
                $filtered[] = $service;
            }
        }
        
        return $filtered;
    }

    /**
     * Get services by service group ID
     */
    public static function getServicesByServiceGroup($serviceGroupId)
    {
        $services = self::getServices();
        $filtered = [];
        
        foreach ($services as $service) {
            if ($service['service_group_id'] == $serviceGroupId) {
                $filtered[] = $service;
            }
        }
        
        return $filtered;
    }

    /**
     * Get service by ID
     */
    public static function getService($id)
    {
        $services = self::getServices();
        
        foreach ($services as $service) {
            if ($service['id'] == $id) {
                return $service;
            }
        }
        
        return null;
    }

    /**
     * Get service by slug
     */
    public static function getServiceBySlug($slug)
    {
        $services = self::getServices();
        
        foreach ($services as $service) {
            if ($service['slug'] === $slug) {
                return $service;
            }
        }
        
        return null;
    }

    /**
     * Get services by tags
     */
    public static function getServicesByTags($tags)
    {
        $services = self::getServices();
        $filtered = [];
        
        foreach ($services as $service) {
            $serviceTags = $service['tags'] ?? [];
            if (array_intersect($tags, $serviceTags)) {
                $filtered[] = $service;
            }
        }
        
        return $filtered;
    }

    /**
     * Search services by name or description
     */
    public static function searchServices($query)
    {
        $services = self::getServices();
        $filtered = [];
        $query = strtolower($query);
        
        foreach ($services as $service) {
            $name = strtolower($service['name']);
            $description = strtolower($service['description']);
            
            if (strpos($name, $query) !== false || strpos($description, $query) !== false) {
                $filtered[] = $service;
            }
        }
        
        return $filtered;
    }

    /**
     * Get services within price range
     */
    public static function getServicesByPriceRange($minPrice, $maxPrice)
    {
        $services = self::getServices();
        $filtered = [];
        
        foreach ($services as $service) {
            $serviceMin = $service['price_range_min'] ?? 0;
            $serviceMax = $service['price_range_max'] ?? PHP_INT_MAX;
            
            if ($serviceMin <= $maxPrice && $serviceMax >= $minPrice) {
                $filtered[] = $service;
            }
        }
        
        return $filtered;
    }

    /**
     * Get services by duration range
     */
    public static function getServicesByDurationRange($minDuration, $maxDuration)
    {
        $services = self::getServices();
        $filtered = [];
        
        foreach ($services as $service) {
            $duration = $service['duration_minutes'] ?? 0;
            
            if ($duration >= $minDuration && $duration <= $maxDuration) {
                $filtered[] = $service;
            }
        }
        
        return $filtered;
    }

    /**
     * Get complete service hierarchy (Business Type -> Service Group -> Services)
     */
    public static function getServiceHierarchy()
    {
        $businessTypes = self::getBusinessTypes();
        $serviceGroups = self::getServiceGroups();
        $services = self::getServices();
        
        $hierarchy = [];
        
        foreach ($businessTypes as $businessType) {
            $businessTypeId = $businessType['id'];
            $businessType['service_groups'] = [];
            
            foreach ($serviceGroups as $serviceGroup) {
                if ($serviceGroup['business_type_id'] == $businessTypeId) {
                    $serviceGroupId = $serviceGroup['id'];
                    $serviceGroup['services'] = [];
                    
                    foreach ($services as $service) {
                        if ($service['service_group_id'] == $serviceGroupId) {
                            $serviceGroup['services'][] = $service;
                        }
                    }
                    
                    $businessType['service_groups'][] = $serviceGroup;
                }
            }
            
            $hierarchy[] = $businessType;
        }
        
        return $hierarchy;
    }

    /**
     * Refresh cached data
     */
    public static function refresh()
    {
        self::$data = null;
        return self::loadData();
    }
}
