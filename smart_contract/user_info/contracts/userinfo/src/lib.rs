#![no_std]
use soroban_sdk::{
    contract, contractimpl, symbol_short, Address, Env, String, Symbol, Map,
};

#[contract]
pub struct UserContract;

#[contractimpl]
impl UserContract {
    pub fn store_info(
        env: Env,
        user: Address,
        first_name: String,
        last_name: String,
        phone: String,
        email: String,
    ) {
        // Require the wallet owner to authorize
        user.require_auth();

        // Key for storage
        let key = symbol_short!("usr_info");

        // Create a map to store the user data
        let mut data: Map<Symbol, String> = Map::new(&env);

        data.set(symbol_short!("fname"), first_name);
        data.set(symbol_short!("lname"), last_name);
        data.set(symbol_short!("phone"), phone);
        data.set(symbol_short!("email"), email);
        data.set(symbol_short!("user"), user.to_string());

        // Save into persistent storage
        env.storage().persistent().set(&(user.clone(), key), &data);
    }

    pub fn get_info(env: Env, user: Address) -> Map<Symbol, String> {
        let key = symbol_short!("usr_info");

        // Retrieve from storage or return empty map
        env.storage()
            .persistent()
            .get(&(user.clone(), key))
            .unwrap_or_else(|| Map::new(&env))
    }
}

#[cfg(test)]
mod test;