<?php

declare(strict_types=1);

namespace Eav93\Sbp;

class Bank
{
    public function __construct(
        public readonly string $id,
        public readonly string $name,
        /** @var string[] Former names, oldest first */
        public readonly array $previousNames,
        public readonly ?string $logo,
        public readonly ?string $schema,
        public readonly ?string $package,
        public readonly bool $isDrActive,
        public readonly bool $isWebClientActive,
        public readonly ?string $webClientUrl,
        /** Set only for removed banks (see Banks::getRemovedBanks()) */
        public readonly ?string $removedAt = null,
    ) {}

    public function toArray(): array
    {
        return [
            'id'                => $this->id,
            'name'              => $this->name,
            'previousNames'     => $this->previousNames,
            'logo'              => $this->logo,
            'schema'            => $this->schema,
            'package'           => $this->package,
            'isDrActive'        => $this->isDrActive,
            'isWebClientActive' => $this->isWebClientActive,
            'webClientUrl'      => $this->webClientUrl,
            'removedAt'         => $this->removedAt,
        ];
    }
}
