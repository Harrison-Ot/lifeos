<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DomainRecord extends Model
{
    protected $guarded = []; // Only server-validated fields are passed to fill().

    public function replicate(?array $except = null)
    {
        $copy = parent::replicate($except);
        $copy->setTable($this->getTable());
        $copy->setConnection($this->getConnectionName());
        $copy->mergeCasts($this->getCasts());

        return $copy;
    }

    public static function resource(string $key): self
    {
        abort_unless(config("lifeos.$key"), 404);
        $model = new self;
        $model->setTable(config("lifeos.$key.table"));
        $casts = [];
        foreach (config("lifeos.$key.fields") as $name => $field) {
            if ($field['type'] === 'private') {
                $casts[$name] = 'encrypted';
            }
            if (in_array($field['type'], ['int', 'money', 'ref', 'debt'])) {
                $casts[$name] = 'integer';
            }
            if ($field['type'] === 'datetime') {
                $casts[$name] = 'immutable_datetime';
            }
            if ($field['type'] === 'bool') {
                $casts[$name] = 'boolean';
            }
        }

        return $model->mergeCasts($casts);
    }
}
