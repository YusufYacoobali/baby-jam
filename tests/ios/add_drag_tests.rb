# Run only in a fresh CI checkout, after Expo prebuild and pod install.
# Attach the test to the generated app without shipping a test target.
require 'xcodeproj'

project = Xcodeproj::Project.open('ios/BabyJam.xcodeproj')
game = project.targets.find { |t| t.name == 'BabyJam' }
raise 'Build the Baby Jam iOS project first' unless game

tests = project.new_target(:ui_test_bundle, 'FruitDragTests', :ios, '16.4', nil, :swift)
tests.add_dependency(game)
tests.add_file_references([project.main_group.new_file('../tests/ios/StandDragUITests.swift')])
tests.build_configurations.each do |config|
  config.build_settings.merge!(
    'GENERATE_INFOPLIST_FILE' => 'YES',
    'PRODUCT_NAME' => '$(TARGET_NAME)',
    'PRODUCT_BUNDLE_IDENTIFIER' => 'com.yacoobali.babyjam.FruitDragTests',
    'SDKROOT' => 'iphoneos',
    'TARGETED_DEVICE_FAMILY' => '1,2',
    'LD_RUNPATH_SEARCH_PATHS' => '$(inherited) @executable_path/Frameworks @loader_path/Frameworks',
    'SWIFT_VERSION' => '5.0',
    'TEST_TARGET_NAME' => game.name
  )
end
project.root_object.attributes['TargetAttributes'] ||= {}
project.root_object.attributes['TargetAttributes'][tests.uuid] = { 'TestTargetID' => game.uuid }
project.save

scheme = Xcodeproj::XCScheme.new
scheme.configure_with_targets(game, tests, launch_target: true)
scheme.test_action.build_configuration = 'Release'
scheme.save_as(project.path, 'FruitDrag')
