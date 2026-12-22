Pod::Spec.new do |s|
  s.name = 'AppIcon'
  s.version = '1.0.0'
  s.summary = "Change l'icône de SELAH"
  s.author = 'KP Studio'
  s.homepage = 'https://github.com/kylianpigeon-create/SELAH'
  s.platforms = { :ios => '16.4' }
  s.swift_version = '5.9'
  s.source = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
