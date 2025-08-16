#![cfg(test)]

use soroban_sdk::{testutils::Address as _, Address, Env, Map, String, symbol_short};

// Import your contract
use crate::{UserContract, UserContractClient};

#[test]
fn test_store_and_get_info() {
    // Create a test environment
    let env = Env::default();
    env.mock_all_auths();

    // Register and deploy the contract
    let contract_id = env.register_contract(None, UserContract);
    let client = UserContractClient::new(&env, &contract_id);

    // Generate a mock user address using testutils
    let user = Address::generate(&env);

    // Store user info using the client
    client.store_info(
        &user,
        &String::from_str(&env, "John"),
        &String::from_str(&env, "Doe"),
        &String::from_str(&env, "+256700000000"),
        &String::from_str(&env, "john@example.com"),
    );

    // Retrieve stored info using the client
    let stored_data: Map<soroban_sdk::Symbol, String> = client.get_info(&user);

    // Assertions to check stored values
    assert_eq!(
        stored_data.get(symbol_short!("fname")).unwrap(),
        String::from_str(&env, "John")
    );
    assert_eq!(
        stored_data.get(symbol_short!("lname")).unwrap(),
        String::from_str(&env, "Doe")
    );
    assert_eq!(
        stored_data.get(symbol_short!("phone")).unwrap(),
        String::from_str(&env, "+256700000000")
    );
    assert_eq!(
        stored_data.get(symbol_short!("email")).unwrap(),
        String::from_str(&env, "john@example.com")
    );
    assert_eq!(
        stored_data.get(symbol_short!("user")).unwrap(),
        user.to_string()
    );
}

#[test]
fn test_get_info_empty() {
    let env = Env::default();
    
    // Register and deploy the contract
    let contract_id = env.register_contract(None, UserContract);
    let client = UserContractClient::new(&env, &contract_id);
    
    let user = Address::generate(&env);

    // Attempt to get info for user with no data
    let data: Map<soroban_sdk::Symbol, String> = client.get_info(&user);

    // Should return empty map
    assert_eq!(data.keys().len(), 0);
}