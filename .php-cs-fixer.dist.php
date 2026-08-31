<?php
$finder = PhpCsFixer\Finder::create()->in([__DIR__.'/packages/platform/src', __DIR__.'/services'])->exclude(['vendor','var']);
return (new PhpCsFixer\Config())->setRiskyAllowed(false)->setRules([
    '@Symfony' => true,
    'yoda_style' => false,
    'concat_space' => ['spacing' => 'one'],
    'no_multiple_statements_per_line' => true,
])->setFinder($finder);
