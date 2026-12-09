<?php
namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class GenerateShortHashedPasswords extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'password:generate-4char {count=100 : Number of passwords to generate} {--csv= : Optional path to save CSV output}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate random 4-character passwords and hash them with hash seed using the gateway scheme, output CSV';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $count = (int) $this->argument('count');
        if ($count < 1) {
            $this->error('Count must be at least 1.');
            return self::FAILURE;
        }

        $rows = [];
        for ($i = 0; $i < $count; $i++) {
            $plain = $this->generate4CharPassword();
            $hashSeed = Str::random(6);
            $hashed = Hash::make($hashSeed . '.' . $plain);

            $rows[] = [
                'hashed_password' => $hashed,
                'hash' => $hashSeed,
                'real_password' => $plain,
            ];
        }

        // Write CSV
        $csvPath = $this->option('csv') ?: storage_path('app/passwords_4char.csv');
        $this->writeCsv($csvPath, $rows);
        $this->info("Saved CSV to: {$csvPath}");

        return self::SUCCESS;
    }

    /**
     * Generate a 4-digit numeric password.
     */
    protected function generate4CharPassword(): string
    {
        // Digits only as requested
        $chars = '0123456789';
        $password = '';
        for ($i = 0; $i < 4; $i++) {
            $password .= $chars[random_int(0, strlen($chars) - 1)];
        }
        return $password;
    }

    /**
     * Write rows to CSV with headers.
     */
    protected function writeCsv(string $path, array $rows): void
    {
        $dir = dirname($path);
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        $fp = fopen($path, 'w');
        // headers
        fputcsv($fp, ['hashed_password', 'hash', 'real_password']);
        foreach ($rows as $row) {
            fputcsv($fp, [$row['hashed_password'], $row['hash'], $row['real_password']]);
        }
        fclose($fp);
    }
}