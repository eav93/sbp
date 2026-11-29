<?php

declare(strict_types=1);

namespace Eav93\Sbp;

use RuntimeException;
use JsonException;

class Banks
{
    private static ?array $cache = null;
    private static string $dataPath = __DIR__ . '/../data/banks.json';

    /** @throws RuntimeException|JsonException */
    private static function load(): array
    {
        if (self::$cache !== null) {
            return self::$cache;
        }

        $json = file_get_contents(self::$dataPath);
        if ($json === false) {
            throw new RuntimeException('Cannot read banks data file: ' . self::$dataPath);
        }

        $data = json_decode($json, true, flags: JSON_THROW_ON_ERROR);
        self::$cache = $data;

        return $data;
    }

    /**
     * @return Bank[]
     * @throws RuntimeException|JsonException
     */
    public static function getBanks(): array
    {
        $data = self::load();

        return array_map(self::makeBank(...), $data['banks']);
    }

    /**
     * Banks that are no longer listed by NSPK, with their last known data and removedAt.
     *
     * @return Bank[]
     * @throws RuntimeException|JsonException
     */
    public static function getRemovedBanks(): array
    {
        $data = self::load();

        return array_map(self::makeBank(...), $data['removedBanks'] ?? []);
    }

    private static function makeBank(array $item): Bank
    {
        return new Bank(
            id: $item['id'],
            name: $item['name'],
            previousNames: $item['previousNames'] ?? [],
            logo: $item['logo'] ?? null,
            schema: $item['schema'] ?? null,
            package: $item['package'] ?? null,
            isDrActive: $item['isDrActive'] ?? false,
            isWebClientActive: $item['isWebClientActive'] ?? false,
            webClientUrl: $item['webClientUrl'] ?? null,
            removedAt: $item['removedAt'] ?? null,
        );
    }

    /** @throws RuntimeException|JsonException */
    public static function getBankById(string $id): ?Bank
    {
        foreach (self::getBanks() as $bank) {
            if ($bank->id === $id) {
                return $bank;
            }
        }

        return null;
    }

    /**
     * @return array{version: string, updatedAt: string}
     * @throws RuntimeException|JsonException
     */
    public static function getMeta(): array
    {
        $data = self::load();

        return [
            'version'   => $data['version'],
            'updatedAt' => $data['updatedAt'],
        ];
    }

    public static function clearCache(): void
    {
        self::$cache = null;
    }
}
