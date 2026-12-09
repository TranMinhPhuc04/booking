<?php

namespace Eds\EdsPackage;

use Illuminate\Support\Facades\Facade;

/**
 * @see \Eds\EdsPackage\Skeleton\SkeletonClass
 */
class EdsPackageFacade extends Facade
{
    /**
     * Get the registered name of the component.
     *
     * @return string
     */
    protected static function getFacadeAccessor()
    {
        return 'eds-package';
    }
}
